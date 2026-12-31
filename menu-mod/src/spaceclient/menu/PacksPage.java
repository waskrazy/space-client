package spaceclient.menu;

import com.google.gson.*;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import net.minecraft.SharedConstants;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.packs.PackSelectionScreen;
import net.minecraft.network.chat.Component;

/** Resource packs from Modrinth that fit this Minecraft and aren't added yet. */
public class PacksPage extends Page {
    public record Pack(String id, String name, String text) { }
    private static final int ROW = 34, STEP = 30; private static final long BIG = 600L << 20;
    private static final int[] TILES = {0xFF7C5CFF, 0xFF3B8FF0, 0xFF2BA866, 0xFFD9772B, 0xFFC2477F, 0xFF2A9DA8};
    private static final HttpClient WEB = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NORMAL).build();
    private static final ExecutorService WORK = Executors.newFixedThreadPool(2, r -> { Thread t = new Thread(r, "Space Client packs"); t.setDaemon(true); return t; });
    private final List<Pack> list = new ArrayList<>(); private final Map<String, String> state = new HashMap<>(); private final List<Btn> shown = new ArrayList<>();
    private Set<String> have; private String find = "", problem = ""; private boolean loading, more = true, changed; private int row, rows, x0, w, offset, turn, pause = -1;
    public PacksPage(Screen back) { super(back, Component.literal("Resource Packs")); load(true); }
    public List<Pack> list() { return list; }
    public String state(String id) { return state.getOrDefault(id, ""); }
    public String problem() { return problem; }

    // ---- the internet part, never on the game's own thread
    private static HttpRequest.Builder ask(String path) { return HttpRequest.newBuilder(URI.create(System.getProperty("spaceclient.packs", "https://api.modrinth.com/v2") + path)).timeout(Duration.ofSeconds(20)).header("User-Agent", "space-client-menu (Minecraft mod)"); }
    private static JsonElement read(HttpRequest q) throws Exception { HttpResponse<String> r = WEB.send(q, HttpResponse.BodyHandlers.ofString()); if (r.statusCode() != 200) throw new java.io.IOException("answer " + r.statusCode()); return JsonParser.parseString(r.body()); }
    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }
    private static String mc() { return SharedConstants.getCurrentVersion().name(); }
    private static String hash(Path p, String kind) throws Exception {
        MessageDigest d = MessageDigest.getInstance(kind); try (var in = Files.newInputStream(p)) { byte[] b = new byte[1 << 16]; for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n); } return HexFormat.of().formatHex(d.digest());
    }
    /** Which Modrinth packs are in the folder already. Only fingerprints of the files are sent. */
    private static Set<String> owned(Path dir) {
        Set<String> ids = ConcurrentHashMap.newKeySet();
        try {
            JsonArray h = new JsonArray(); try (var s = Files.newDirectoryStream(dir, "*.zip")) { for (Path p : s) if (Files.isRegularFile(p)) h.add(hash(p, "SHA-1")); } if (h.isEmpty()) return ids;
            JsonObject o = new JsonObject(); o.add("hashes", h); o.addProperty("algorithm", "sha1");
            for (var e : read(ask("/version_files").header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(o.toString())).build()).getAsJsonObject().entrySet()) ids.add(e.getValue().getAsJsonObject().get("project_id").getAsString());
        } catch (Exception e) { /* then they simply stay in the list */ }
        return ids;
    }
    private void load(boolean fresh) {
        if (fresh) { turn++; offset = 0; row = 0; more = true; list.clear(); } else if (loading || !more) return;
        loading = true; problem = ""; int mine = turn, from = offset; String q = find.trim(); Set<String> known = have; Path dir = net.minecraft.client.Minecraft.getInstance().getResourcePackDirectory(); var game = net.minecraft.client.Minecraft.getInstance();
        WORK.execute(() -> {
            Set<String> got = known == null ? owned(dir) : known; List<Pack> found = new ArrayList<>(); String bad = ""; int total = 0;
            try {
                JsonObject o = read(ask("/search?limit=" + STEP + "&offset=" + from + "&index=" + (q.isEmpty() ? "downloads" : "relevance") + "&query=" + enc(q) + "&facets=" + enc("[[\"project_type:resourcepack\"],[\"versions:" + mc() + "\"]]")).build()).getAsJsonObject(); total = o.get("total_hits").getAsInt();
                for (JsonElement e : o.getAsJsonArray("hits")) { JsonObject p = e.getAsJsonObject(); String id = p.get("project_id").getAsString(); if (!got.contains(id)) found.add(new Pack(id, p.get("title").getAsString(), p.get("description").getAsString().replace('\n', ' '))); }
            } catch (Exception e) { bad = "offline"; }
            String b = bad; int all = total;
            game.execute(() -> { if (have == null) have = got; if (mine != turn) return; loading = false; problem = b; offset = from + STEP; more = b.isEmpty() && offset < all; for (Pack p : found) if (!list.contains(p)) list.add(p); fill(); });
        });
    }
    private void add(Pack p) {
        String s = state(p.id); if (s.equals("adding") || s.equals("added")) return; state.put(p.id, "adding"); Path dir = minecraft.getResourcePackDirectory(); var game = minecraft;
        WORK.execute(() -> {
            String name = null; Path part = null;
            try {
                JsonObject best = null; for (JsonElement e : read(ask("/project/" + enc(p.id) + "/version?loaders=" + enc("[\"minecraft\"]") + "&game_versions=" + enc("[\"" + mc() + "\"]")).build()).getAsJsonArray()) { JsonObject v = e.getAsJsonObject(); if (best == null || !best.get("version_type").getAsString().equals("release") && v.get("version_type").getAsString().equals("release")) best = v; }
                JsonObject file = null; for (JsonElement e : best.getAsJsonArray("files")) { JsonObject f = e.getAsJsonObject(); if (file == null || f.get("primary").getAsBoolean()) file = f; }
                URI from = URI.create(file.get("url").getAsString()); if (!"https".equals(from.getScheme()) || !"cdn.modrinth.com".equals(from.getHost()) || file.get("size").getAsLong() > BIG) throw new java.io.IOException("unexpected file");
                String clean = file.get("filename").getAsString().replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").replaceAll("^\\.+", ""); if (!clean.toLowerCase(Locale.ROOT).endsWith(".zip") || clean.length() < 5) throw new java.io.IOException("not a pack");
                Files.createDirectories(dir); part = Files.createTempFile(dir, "space-client-", ".part");
                if (WEB.send(HttpRequest.newBuilder(from).timeout(Duration.ofMinutes(10)).header("User-Agent", "space-client-menu (Minecraft mod)").build(), HttpResponse.BodyHandlers.ofFile(part)).statusCode() != 200) throw new java.io.IOException("no file");
                String want = file.getAsJsonObject("hashes").get("sha512").getAsString(); if (!hash(part, "SHA-512").equalsIgnoreCase(want)) throw new java.io.IOException("damaged download");
                Path to = dir.resolve(clean); for (int n = 2; Files.exists(to) && !hash(to, "SHA-512").equalsIgnoreCase(want); n++) to = dir.resolve(clean.substring(0, clean.length() - 4) + " (" + n + ").zip"); // never over another file
                if (!Files.exists(to)) Files.move(part, to); name = to.getFileName().toString();
            } catch (Exception e) { System.out.println("[Space Client] " + p.name + " wasn't added: " + e); } finally { if (part != null) try { Files.deleteIfExists(part); } catch (Exception e) { /* left behind */ } }
            String done = name; game.execute(() -> {
                if (done == null) { state.put(p.id, "failed"); return; }
                var packs = game.getResourcePackRepository(); packs.reload(); packs.addPack("file/" + done); state.put(p.id, "added"); if (have != null) have.add(p.id); changed = true;
                if (game.gui.screen() != this) apply(); // the page was closed in the meantime
            });
        });
    }
    /** Turns the new packs on. Once, on the way out, because the game has to load its pictures again. */
    private void apply() { if (changed) { changed = false; minecraft.options.updateResourcePacks(minecraft.getResourcePackRepository()); } }
    @Override public void onClose() { apply(); super.onClose(); }

    // ---- the page
    @Override protected void init() {
        w = Math.min(width - 24, 380); x0 = (width - w) / 2; rows = Math.max(1, (height - 46 - 30) / ROW); shown.clear();
        EditBox search = new EditBox(font, x0 + w - 120, 7, 120, 16, Component.literal(say("search"))); search.setMaxLength(60); search.setValue(find); search.setHint(Component.literal(say("search"))); search.setResponder(s -> { if (!s.equals(find)) { find = s; pause = 8; } }); addRenderableWidget(search);
        String[] tabs = {say("newpacks"), say("mypacks")}; int tx = x0;
        for (int i = 0; i < 2; i++) {
            boolean on = i == 0; int tw = Draw.width(tabs[i]) + 14;
            addRenderableWidget(new Btn(tx, 27, tw, 15, tabs[i], (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 15, on ? Draw.ACCENT : hot ? 0xF03A4576 : 0xFF1C2340); Draw.mid(g, b.label(), b.getX() + b.getWidth() / 2, b.getY() + 4, Draw.WHITE); }, on ? () -> { } : this::mine)); tx += tw + 4;
        }
        addRenderableWidget(new Btn(width / 2 - 60, height - 24, 120, 18, say("done"), Btn::plain, this::onClose)); fill();
    }
    /** The game's own screen: turn packs on and off, or change their order. */
    private void mine() { changed = false; open(new PackSelectionScreen(minecraft.getResourcePackRepository(), r -> { minecraft.options.updateResourcePacks(r); open(this); }, minecraft.getResourcePackDirectory(), Component.translatable("resourcePack.title"))); }
    @Override public void tick() { super.tick(); if (pause >= 0 && pause-- == 0) { load(true); fill(); } }
    private void fill() {
        if (font == null) return; for (Btn b : shown) removeWidget(b); shown.clear(); row = Math.clamp(row, 0, Math.max(0, list.size() - rows)); if (list.size() - row < rows * 2 && problem.isEmpty()) load(false);
        for (int i = row; i < Math.min(list.size(), row + rows); i++) {
            Pack p = list.get(i); Btn b = new Btn(x0 + w - 70, 53 + (i - row) * ROW, 64, 16, p.name + ": " + say("add"), (g, k, hot) -> {
                String s = state(p.id); int c = s.equals("added") || s.equals("adding") ? Draw.OFF : s.equals("failed") ? 0xFFB8433F : Draw.GREEN; Draw.round(g, k.getX(), k.getY(), 64, 16, hot && !s.startsWith("add") ? Draw.mix(c, 0xFFFFFFFF, .15f) : c); Draw.mid(g, Draw.fit(say(s.isEmpty() ? "add" : s), 60), k.getX() + 32, k.getY() + 4, Draw.WHITE);
            }, () -> add(p)); shown.add(b); addRenderableWidget(b);
        }
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.round(g, x0 - 8, 2, w + 16, height - 4, Draw.PANEL); Draw.text(g, Draw.fit(Component.translatable("resourcePack.title").getString(), w - 130), x0, 11, Draw.WHITE); g.text(font, "modrinth.com", x0 + w - font.width("modrinth.com"), 31, Draw.SOFT, false);
        if (list.isEmpty()) { String t = say(loading || pause >= 0 ? "loading" : problem.isEmpty() ? "nopacks" : "offline"); int y = 70; for (var l : font.split(Component.literal(t), w - 20)) { g.text(font, l, x0 + 10, y, Draw.SOFT, false); y += 11; } }
        for (int i = row; i < Math.min(list.size(), row + rows); i++) {
            Pack p = list.get(i); int y = 46 + (i - row) * ROW; Draw.round(g, x0, y, w, ROW - 4, my >= y && my < y + ROW - 4 && mx >= x0 && mx < x0 + w ? Draw.CARD_HOT : Draw.CARD); Draw.round(g, x0 + 5, y + 5, 20, 20, TILES[Math.floorMod(p.id.hashCode(), TILES.length)]);
            Draw.mid(g, p.name.isEmpty() ? "?" : new String(Character.toChars(Character.toUpperCase(p.name.codePointAt(0)))), x0 + 15, y + 11, Draw.WHITE); Draw.text(g, Draw.fit(p.name, w - 110), x0 + 31, y + 5, Draw.WHITE); g.text(font, Draw.fit(p.text, w - 110), x0 + 31, y + 17, Draw.SOFT, false);
        }
        if (list.size() > rows) { int h = rows * ROW - 4, bar = Math.max(12, h * rows / list.size()), y = 46 + (h - bar) * row / (list.size() - rows); g.fill(x0 + w + 2, 46, x0 + w + 4, 46 + h, 0xFF1C2340); g.fill(x0 + w + 2, y, x0 + w + 4, y + bar, Draw.ACCENT); }
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}
