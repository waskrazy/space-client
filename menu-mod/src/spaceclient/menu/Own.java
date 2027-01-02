package spaceclient.menu;

import com.google.gson.*;
import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.function.Consumer;
import java.util.zip.*;
import net.fabricmc.loader.api.*;
import net.fabricmc.loader.api.metadata.ModOrigin;
import net.fabricmc.loader.api.metadata.version.VersionPredicate;
import net.minecraft.client.Minecraft;

/**
 * The mods in this instance's folder. Minecraft reads mods only while it starts, so a change here counts from the next start.
 * Windows keeps the files of running mods locked. Turning one of those off is written down, and the Space Client app does it before the next Play.
 */
public final class Own {
    /** One file in the mods folder. "on" is what the next start will do, "running" is what the game has right now. */
    public static final class Item {
        final String file; String id = "", name, version = ""; final Map<String, String> ids = new HashMap<>(); JsonObject needs = new JsonObject(), breaks = new JsonObject(); boolean on, running;
        Item(String file) { this.file = file; name = file.replaceAll("(?i)\\.jar$", ""); }
        public String name() { return name; }
        public String file() { return file; }
        public boolean on() { return on; }
        public boolean running() { return running; }
        boolean ours() { return id.equals("space-client-menu") || id.equals("space-client-icon"); }
    }
    /** A reason the player should read. */
    static final class Say extends Exception { Say(String t) { super(t); } }
    private static final Path DIR = FabricLoader.getInstance().getGameDir().resolve("mods"), LATER = Path.of("config", "space-client-off.json");
    private static final String OFF = ".disabled"; private static final long BIG = 300L << 20;
    private static final Map<String, Item> seen = new HashMap<>(); private static final Set<String> later = new TreeSet<>(); private static boolean loaded;
    private static volatile List<Item> items = List.of(); static boolean scanned;
    /** Modrinth's name for each file here. Only asked for when the player wants to add something. */
    private static Map<String, String> known;
    private Own() { }
    public static List<Item> items() { return items; }
    public static long waiting() { return items.stream().filter(i -> i.on != i.running).count(); }

    // ---- reading the folder
    private static void note() {
        if (loaded) return; loaded = true;
        try { for (JsonElement e : JsonParser.parseString(Files.readString(LATER)).getAsJsonArray()) later.add(e.getAsString()); } catch (IOException | RuntimeException e) { /* nothing is waiting */ }
    }
    private static void save() throws IOException { JsonArray a = new JsonArray(); later.forEach(a::add); Files.createDirectories(LATER.getParent()); Path t = LATER.resolveSibling("space-client-off.json.new"); Files.writeString(t, a.toString()); Files.move(t, LATER, StandardCopyOption.REPLACE_EXISTING); }
    private static void look(Item to, InputStream in, int deep) throws IOException {
        ZipInputStream z = new ZipInputStream(in);
        for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
            if (e.getName().equals("fabric.mod.json")) {
                JsonObject j = JsonParser.parseString(new String(z.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8)).getAsJsonObject(); String id = j.get("id").getAsString(), v = j.get("version").getAsString(); to.ids.put(id, v);
                if (j.has("provides")) for (JsonElement p : j.getAsJsonArray("provides")) to.ids.putIfAbsent(p.getAsString(), v);
                if (deep == 0) { to.id = id; to.version = v; if (j.has("name")) to.name = j.get("name").getAsString(); if (j.has("depends")) to.needs = j.getAsJsonObject("depends"); if (j.has("breaks")) to.breaks = j.getAsJsonObject("breaks"); }
            } else if (deep < 3 && e.getName().startsWith("META-INF/jars/") && e.getName().endsWith(".jar")) look(to, new ByteArrayInputStream(z.readAllBytes()), deep + 1);
        }
    }
    private static Item read(Path p, String file) { Item i = new Item(file); try (InputStream in = new BufferedInputStream(Files.newInputStream(p))) { look(i, in, 0); } catch (IOException | RuntimeException e) { /* it still gets a line, with its file name */ } return i; }
    /** Everything in the folder. Reads each file once. */
    private static synchronized List<Item> read() {
        Set<String> live = new HashSet<>(); for (ModContainer m : FabricLoader.getInstance().getAllMods()) if (m.getOrigin().getKind() == ModOrigin.Kind.PATH) for (Path p : m.getOrigin().getPaths()) if (p.getFileName() != null && p.toAbsolutePath().normalize().startsWith(DIR.toAbsolutePath().normalize())) live.add(p.getFileName().toString());
        Map<String, Item> out = new HashMap<>();
        try (var s = Files.newDirectoryStream(DIR)) {
            for (Path p : s) {
                String n = p.getFileName().toString(); boolean off = n.endsWith(OFF); String file = off ? n.substring(0, n.length() - OFF.length()) : n; if (!file.toLowerCase(Locale.ROOT).endsWith(".jar") || !Files.isRegularFile(p) || off && out.containsKey(file)) continue;
                String key = file + ":" + Files.size(p) + ":" + Files.getLastModifiedTime(p).toMillis(); Item i = seen.get(key); if (i == null) seen.put(key, i = read(p, file)); i.on = !off; i.running = live.contains(file); out.put(file, i);
            }
        } catch (IOException e) { System.err.println("[Space Client] the mods folder can't be read: " + e); }
        List<Item> l = new ArrayList<>(out.values()); l.sort(Comparator.comparing(i -> i.name.toLowerCase(Locale.ROOT))); return l;
    }
    private static void take(List<Item> l) { note(); for (Item i : l) if (later.contains(i.file)) i.on = false; items = List.copyOf(l); scanned = true; }
    public static void scan(Runnable done) { var game = Minecraft.getInstance(); Work.POOL.execute(() -> { List<Item> l = read(); game.execute(() -> { take(l); done.run(); }); }); }

    // ---- what fits together
    private static boolean in(JsonElement range, String version, boolean unsure) {
        try { Version v = Version.parse(version); for (JsonElement e : range.isJsonArray() ? range.getAsJsonArray() : List.of(range)) if (VersionPredicate.parse(e.getAsString()).test(v)) return true; return false; } catch (VersionParsingException | RuntimeException e) { return unsure; }
    }
    private static Item from(Collection<Item> l, String id, Item not) { for (Item i : l) if (i != not && i.ids.containsKey(id)) return i; return null; }
    private static String text(String key, String... a) { String s = Page.say(key); for (int i = 0; i < a.length; i++) s = s.replace("{" + i + "}", a[i]); return s; }
    /** Would the next start work with these extra mods? Fabric stops the game when a mod is missing something or two mods can't be together. */
    private static void fit(List<Item> extra) throws Say {
        List<Item> all = new ArrayList<>(extra); for (Item i : items) if (i.on && !extra.contains(i)) all.add(i);
        for (Item n : extra) for (var e : n.needs.entrySet()) {
            String k = e.getKey(); if (n.ids.containsKey(k)) continue; Item has = from(all, k, n); String v = has != null ? has.ids.get(k) : from(items, k, null) != null ? null : FabricLoader.getInstance().getModContainer(k).map(m -> m.getMetadata().getVersion().getFriendlyString()).orElse(null);
            if (v == null) throw new Say(text("modmissing", n.name, k)); if (!in(e.getValue(), v, true)) throw new Say(text("modclash", n.name, has == null ? k + " " + v : has.name + " " + v));
        }
        for (Item a : extra) for (Item b : all) if (a != b) for (Item[] p : new Item[][]{{a, b}, {b, a}}) for (var e : p[0].breaks.entrySet()) { String v = p[1].ids.get(e.getKey()); if (v != null && in(e.getValue(), v, false)) throw new Say(text("modclash", a.name, b.name)); }
    }

    // ---- turning on and off
    private static void put(Item i, boolean on) throws IOException {
        Path f = DIR.resolve(i.file), o = DIR.resolve(i.file + OFF);
        if (on) { if (later.remove(i.file)) save(); if (!Files.exists(f)) Files.move(o, f); }
        else if (i.running) { later.add(i.file); save(); }
        else Files.move(f, o, StandardCopyOption.REPLACE_EXISTING);
        i.on = on;
    }
    /** Turn a mod on, with the mods it needs, or off. What comes back is for the player: why it can't, or what else changed. */
    public static String set(Item i, boolean on) {
        note(); if (i.on == on) return "";
        try {
            if (!on) {
                for (Item o : items) if (o.on && o != i) for (String k : o.needs.keySet()) if (i.ids.containsKey(k) && !o.ids.containsKey(k)) { boolean other = false; for (Item x : items) if (x != i && x.on && x.ids.containsKey(k)) other = true; if (!other) return text("modneeded", o.ours() ? "Space Client" : o.name); }
                put(i, false); return "";
            }
            List<Item> l = new ArrayList<>(List.of(i));
            for (int n = 0; n < l.size(); n++) for (String k : l.get(n).needs.keySet()) { boolean got = l.stream().anyMatch(x -> x.ids.containsKey(k)) || items.stream().anyMatch(x -> x.on && x.ids.containsKey(k)); Item has = got ? null : from(items, k, null); if (has != null) l.add(has); }
            fit(l); StringJoiner more = new StringJoiner(", "); for (int n = l.size() - 1; n >= 0; n--) { put(l.get(n), true); if (n > 0) more.add(l.get(n).name); } return more.length() == 0 ? "" : text("modalso", more.toString());
        } catch (Say s) { return s.getMessage(); } catch (IOException e) { System.err.println("[Space Client] " + i.file + " wasn't changed: " + e); return Page.say("modstuck"); }
    }

    // ---- adding from Modrinth
    private static String str(JsonObject o, String k) { JsonElement e = o.get(k); return e == null || e.isJsonNull() ? "" : e.getAsString(); }
    private static synchronized Map<String, String> known() throws Exception {
        if (known != null) return known; Map<String, String> by = new HashMap<>(), out = new HashMap<>(); JsonArray h = new JsonArray();
        try (var s = Files.newDirectoryStream(DIR)) { for (Path p : s) { String n = p.getFileName().toString(); if (n.matches("(?i).*\\.jar(\\.disabled)?") && Files.isRegularFile(p)) { String x = PacksPage.hash(p, "SHA-1"); by.put(x, n.endsWith(OFF) ? n.substring(0, n.length() - OFF.length()) : n); h.add(x); } } }
        if (!h.isEmpty()) { JsonObject o = new JsonObject(); o.add("hashes", h); o.addProperty("algorithm", "sha1"); for (var e : PacksPage.read(PacksPage.ask("/version_files").header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(o.toString())).build()).getAsJsonObject().entrySet()) out.put(e.getValue().getAsJsonObject().get("project_id").getAsString(), by.get(e.getKey())); }
        return known = out;
    }
    public record Found(String id, String name, String text) { }
    /** Mods for this Minecraft that aren't here yet. Runs in the background. */
    static List<Found> search(String q, int from, int step, int[] total) throws Exception {
        JsonObject o = PacksPage.read(PacksPage.ask("/search?limit=" + step + "&offset=" + from + "&index=" + (q.isEmpty() ? "downloads" : "relevance") + "&query=" + PacksPage.enc(q) + "&facets=" + PacksPage.enc("[[\"project_type:mod\"],[\"categories:fabric\"],[\"versions:" + PacksPage.mc() + "\"],[\"client_side:required\",\"client_side:optional\"]]")).build()).getAsJsonObject();
        total[0] = o.get("total_hits").getAsInt(); Set<String> have = known().keySet(); List<Found> l = new ArrayList<>();
        for (JsonElement e : o.getAsJsonArray("hits")) { JsonObject p = e.getAsJsonObject(); String id = str(p, "project_id"); if (!have.contains(id)) l.add(new Found(id, str(p, "title"), str(p, "description").replace('\n', ' '))); }
        return l;
    }
    /** The newest fitting version of a mod, and of everything it needs. */
    private static void plan(String pid, String name, Map<String, JsonObject> out, Set<String> wake) throws Exception {
        if (out.containsKey(pid)) return; JsonObject best = null; if (name == null) name = str(PacksPage.read(PacksPage.ask("/project/" + PacksPage.enc(pid)).build()).getAsJsonObject(), "title");
        for (JsonElement e : PacksPage.read(PacksPage.ask("/project/" + PacksPage.enc(pid) + "/version?loaders=" + PacksPage.enc("[\"fabric\"]") + "&game_versions=" + PacksPage.enc("[\"" + PacksPage.mc() + "\"]")).build()).getAsJsonArray()) { JsonObject v = e.getAsJsonObject(); if (best == null || !str(best, "version_type").equals("release") && str(v, "version_type").equals("release")) best = v; }
        if (best == null) throw new Say(text("modnofit", name, PacksPage.mc())); JsonObject file = null; for (JsonElement e : best.getAsJsonArray("files")) { JsonObject f = e.getAsJsonObject(); if (file == null || f.get("primary").getAsBoolean()) file = f; }
        URI u = URI.create(str(file, "url")); if (!"https".equals(u.getScheme()) || !"cdn.modrinth.com".equals(u.getHost()) || file.get("size").getAsLong() > BIG) throw new IOException("unexpected file"); out.put(pid, file);
        if (best.has("dependencies")) for (JsonElement e : best.getAsJsonArray("dependencies")) { JsonObject d = e.getAsJsonObject(); String p = str(d, "project_id"); if (p.isEmpty() || !str(d, "dependency_type").equals("required")) continue; String here = known().get(p); if (here == null) plan(p, null, out, wake); else wake.add(here); }
    }
    private record Part(Path at, String want, Item item) { }
    /** Put a mod in the folder, with the mods it needs. Nothing is added unless all of it arrived and fits. */
    static void add(Found m, Consumer<String> done) {
        var game = Minecraft.getInstance();
        Work.POOL.execute(() -> {
            List<Part> parts = new ArrayList<>(); Map<String, JsonObject> plan = new LinkedHashMap<>(); Set<String> wake = new HashSet<>(); String bad = null; List<Item> now = null;
            try {
                plan(m.id, m.name, plan, wake); Files.createDirectories(DIR);
                for (JsonObject f : plan.values()) {
                    String name = str(f, "filename").replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").replaceAll("^\\.+", ""); if (!name.toLowerCase(Locale.ROOT).endsWith(".jar") || name.length() < 5) throw new IOException("not a mod"); Path p = Files.createTempFile(DIR, "space-client-", ".part"); String want = str(f.getAsJsonObject("hashes"), "sha512"); parts.add(new Part(p, want, null));
                    if (PacksPage.WEB.send(HttpRequest.newBuilder(URI.create(str(f, "url"))).timeout(Duration.ofMinutes(10)).header("User-Agent", "space-client-menu (Minecraft mod)").build(), HttpResponse.BodyHandlers.ofFile(p)).statusCode() != 200) throw new IOException("no file");
                    if (!PacksPage.hash(p, "SHA-512").equalsIgnoreCase(want)) throw new IOException("damaged download"); Item i = read(p, name); if (i.id.isEmpty()) throw new IOException("not a Fabric mod"); parts.set(parts.size() - 1, new Part(p, want, i));
                }
                now = read();
            } catch (Say s) { bad = s.getMessage(); } catch (Exception e) { System.err.println("[Space Client] " + m.name + " wasn't added: " + e); bad = Page.say("modfailed"); }
            String why = bad; List<Item> fresh = now;
            game.execute(() -> { String t = why != null ? why : finish(parts, wake, fresh); for (Part p : parts) try { Files.deleteIfExists(p.at); } catch (IOException e) { /* left behind, Minecraft ignores it */ } if (why == null && t.isEmpty()) scan(() -> done.accept("")); else done.accept(t); });
        });
    }
    private static String finish(List<Part> parts, Set<String> wake, List<Item> fresh) {
        take(fresh); List<Path> put = new ArrayList<>();
        try {
            List<Part> use = new ArrayList<>(); List<Item> extra = new ArrayList<>(), up = new ArrayList<>();
            for (Part p : parts) { Item has = from(items, p.item.id, null); if (has == null) { use.add(p); extra.add(p.item); } else if (!has.on) up.add(has); }
            for (Item i : items) if (!i.on && wake.contains(i.file) && !up.contains(i)) up.add(i);
            extra.addAll(up); fit(extra);
            for (Part p : use) { String n = p.item.file; Path to = DIR.resolve(n); for (int k = 2; Files.exists(to) || Files.exists(DIR.resolve(to.getFileName() + OFF)); k++) to = DIR.resolve(n.substring(0, n.length() - 4) + " (" + k + ").jar"); Files.move(p.at, to); put.add(to); } // never over another file
            for (Item i : up) put(i, true);
            synchronized (Own.class) { known = null; } return "";
        } catch (Say s) { return s.getMessage(); }
        catch (IOException e) { for (Path p : put) try { Files.deleteIfExists(p); } catch (IOException x) { /* shown in the list */ } System.err.println("[Space Client] not added: " + e); return Page.say("modfailed"); }
    }
}
