package spaceclient.menu;

import com.mojang.blaze3d.platform.NativeImage;
import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.List;
import java.util.stream.Stream;
import javax.imageio.ImageIO;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.resources.Identifier;

/** Pictures that don't come from a resource pack: server logos, world pictures and the start screen's background. */
public final class Pics {
    public static final String[] SCENES = {"moon", "mars", "ice", "lava", "alien"};
    static final Path DIR = Path.of("config", "space-client-backgrounds");
    private static final Set<String> have = new HashSet<>(); private static String shown = "";
    private Pics() { }

    /** Hand a picture to the game under a name of ours. */
    static String put(String key, BufferedImage b) {
        String id = "space-client-menu:made/" + Integer.toHexString(key.hashCode()) + "_" + key.length(); Identifier i = Identifier.parse(id); var tm = Minecraft.getInstance().getTextureManager();
        if (have.contains(id)) tm.release(i);
        NativeImage n = new NativeImage(b.getWidth(), b.getHeight(), false); for (int y = 0; y < b.getHeight(); y++) for (int x = 0; x < b.getWidth(); x++) n.setPixel(x, y, b.getRGB(x, y));
        /*TEX*/
        have.add(id); return id;
    }
    static BufferedImage read(byte[] b) { try { return b == null ? null : ImageIO.read(new ByteArrayInputStream(b)); } catch (IOException | RuntimeException e) { return null; } }
    static BufferedImage read(Path p) { try { return p == null || !Files.isRegularFile(p) ? null : ImageIO.read(p.toFile()); } catch (IOException | RuntimeException e) { return null; } }

    // ---- the background: which one, and how it is shown
    static final Path PLACES = DIR.resolve("places");
    private static final Map<String, Integer> how = new HashMap<>(); private static final Set<String> tiny = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private static BufferedImage src; private static String srcOf = "", onScreen, jobKey, failed = ""; private static java.util.concurrent.CompletableFuture<BufferedImage> job; private static long changed; private static double px = -1, py;
    static String choice() { return Conf.shared("background", "game"); }
    static void choose(String c) { if (c.equals(choice())) return; Conf.share("background", c); int d = num("dim", 0), b = num("blur", 0); reset(); how.put("dim", d); how.put("blur", b); }
    static boolean isScene(String c) { return List.of(SCENES).contains(c); }
    static int tabOf(String c) { return c.equals("game") || isScene(c) ? 0 : c.startsWith("world:") ? 2 : c.startsWith("server:") ? 3 : 1; }
    /** World and server icons are only 64 pixels wide, until a sharp picture was saved while playing there. */
    static boolean small(String c) { return tiny.contains(c); }
    static String name(String c) {
        if (c.equals("game")) return "Minecraft"; if (isScene(c)) return Character.toUpperCase(c.charAt(0)) + c.substring(1); if (c.startsWith("world:")) { for (Recent.Item i : Recent.worlds) if (c.equals("world:" + i.world.getLevelId())) return i.name; return c.substring(6); }
        if (c.startsWith("server:")) { for (Recent.Item i : Recent.servers) if (c.equals("server:" + i.server.ip)) return i.name; return c.substring(7); } return Path.of(c).getFileName().toString();
    }
    public static int num(String k, int d) { return how.computeIfAbsent(k, x -> Conf.num(Conf.shared("back." + x, ""), d)); }
    static void set(String k, int v) { how.put(k, v); changed = System.currentTimeMillis(); }
    static void save() { for (var e : how.entrySet()) if (!Conf.shared("back." + e.getKey(), "").equals("" + e.getValue())) Conf.share("back." + e.getKey(), "" + e.getValue()); }
    public static void zoom(int d) { set("zoom", Math.clamp(num("zoom", 100) + d * 10, 40, 400)); }
    static void reset() { how.put("zoom", 100); how.put("x", 50); how.put("y", 50); px = -1; changed = 0; }
    /** Dragging: how far, as a part of the window. */
    static void move(double dx, double dy) {
        if (src == null || !srcOf.equals(choice())) return; if (px < 0) { px = num("x", 50); py = num("y", 50); } var w = Minecraft.getInstance().getWindow(); double[] s = size(src, isScene(srcOf), w.getWidth(), w.getHeight(), num("zoom", 100)); double rx = w.getWidth() - s[0], ry = w.getHeight() - s[1];
        if (Math.abs(rx) > 2) px = Math.clamp(px + dx * w.getWidth() / rx * 100, 0, 100); if (Math.abs(ry) > 2) py = Math.clamp(py + dy * w.getHeight() / ry * 100, 0, 100); set("x", (int) Math.round(px)); set("y", (int) Math.round(py));
    }
    /** Photos to choose from: ones the player dropped in, then the newest screenshots. */
    static List<Path> photos() { List<Path> l = new ArrayList<>(newest(DIR, 16)); l.addAll(newest(Path.of("screenshots"), 24)); return l; }
    private static List<Path> newest(Path d, int n) {
        try (Stream<Path> s = Files.list(d)) { return s.filter(Pics::isPhoto).sorted(Comparator.comparingLong((Path p) -> p.toFile().lastModified()).reversed()).limit(n).toList(); } catch (IOException e) { return List.of(); }
    }
    static boolean isPhoto(Path p) { return p.getFileName().toString().toLowerCase(Locale.ROOT).matches(".*\\.(png|jpe?g)"); }
    /** Copy a dropped photo in, and use it. */
    static boolean take(Path from) {
        if (!isPhoto(from) || read(from) == null) return false;
        try { Files.createDirectories(DIR); Path to = DIR.resolve(from.getFileName().toString().replaceAll("[^\\w. -]", "_")); if (!Files.exists(to) || !Files.isSameFile(from, to)) Files.copy(from, to, StandardCopyOption.REPLACE_EXISTING); to.toFile().setLastModified(System.currentTimeMillis()); srcOf = ""; choose(to.toString()); return true; } catch (IOException e) { return false; }
    }
    private static Path placeOf(String c) { return PLACES.resolve(c.replaceAll("[^\\w.-]", "_") + "-" + Integer.toHexString(c.hashCode()) + ".png"); }
    static BufferedImage load(String c) {
        if (isScene(c)) return scene(c, 480, 270); BufferedImage b;
        if (c.startsWith("world:") || c.startsWith("server:")) {
            b = read(placeOf(c)); if (b == null) { if (c.startsWith("world:")) b = read(Minecraft.getInstance().getLevelSource().getBaseDir().resolve(c.substring(6)).resolve("icon.png")); else for (Recent.Item i : Recent.servers) if (c.equals("server:" + i.server.ip)) b = read(i.server.getIconBytes()); if (b != null) tiny.add(c); } else tiny.remove(c);
        } else b = read(Path.of(c));
        while (b != null && b.getWidth() > 5000) b = scaled(b, b.getWidth() / 2, b.getHeight() / 2, true); return b;
    }
    private static BufferedImage scaled(BufferedImage b, int w, int h, boolean soft) { BufferedImage o = new BufferedImage(Math.max(1, w), Math.max(1, h), BufferedImage.TYPE_INT_RGB); Graphics2D g = o.createGraphics(); if (soft) g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR); g.drawImage(b, 0, 0, o.getWidth(), o.getHeight(), null); g.dispose(); return o; }
    /** Halving step by step takes every pixel into account, so small copies stay clean and tiny ones make a soft blur. */
    private static BufferedImage halve(BufferedImage b, int w) { while (b.getWidth() / 2 >= w && b.getHeight() > 3) b = scaled(b, b.getWidth() / 2, b.getHeight() / 2, true); return b; }
    private static double[] size(BufferedImage b, boolean scene, int w, int h, int zoom) { double s = Math.max(w / (double) b.getWidth(), h / (double) b.getHeight()) * zoom / 100; if (!scene && b.getWidth() <= 128) s = Math.min(w / (double) b.getWidth(), h / (double) b.getHeight()) * .42 * zoom / 100; return new double[]{b.getWidth() * s, b.getHeight() * s}; }
    /** The picture at its zoom and place. What it leaves free is filled with a soft, dark copy of itself. */
    static BufferedImage compose(BufferedImage b, boolean scene, int w, int h, int zoom, int x, int y, int dim, int blur) {
        BufferedImage o = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB); Graphics2D g = o.createGraphics(); double[] s = size(b, scene, w, h, zoom); int bw = (int) Math.round(s[0]), bh = (int) Math.round(s[1]), bx = (int) Math.round((w - bw) * x / 100.0), by = (int) Math.round((h - bh) * y / 100.0);
        if (bw < w || bh < h) {
            BufferedImage back = halve(b, 9); for (int k = back.getWidth() * 2; k < w / 2; k *= 2) back = scaled(back, k, Math.max(1, k * b.getHeight() / b.getWidth()), true); double c = Math.max(w / (double) back.getWidth(), h / (double) back.getHeight()); int cw = (int) Math.ceil(back.getWidth() * c), ch = (int) Math.ceil(back.getHeight() * c); g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC); g.drawImage(back, (w - cw) / 2, (h - ch) / 2, cw, ch, null); g.setColor(new Color(6, 8, 20, 110)); g.fillRect(0, 0, w, h);
            for (int k = 6; k > 0; k--) { int e = k * h / 200; g.setColor(new Color(0, 0, 0, 22)); g.fillRoundRect(bx - e, by - e + h / 120, bw + 2 * e, bh + 2 * e, 3 * e, 3 * e); }
        }
        boolean pixels = scene || b.getWidth() <= 128; g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, pixels ? RenderingHints.VALUE_INTERPOLATION_NEAREST_NEIGHBOR : RenderingHints.VALUE_INTERPOLATION_BICUBIC); g.drawImage(pixels ? b : halve(b, bw), bx, by, bw, bh, null); g.dispose();
        if (blur > 0) { BufferedImage k = halve(o, new int[]{0, 240, 96, 40}[blur]); while (k.getWidth() * 2 < w) k = scaled(k, k.getWidth() * 2, k.getHeight() * 2, true); o = scaled(k, w, h, true); }
        if (dim > 0) { g = o.createGraphics(); g.setColor(new Color(0, 0, 0, dim * 50)); g.fillRect(0, 0, w, h); g.dispose(); } return o;
    }
    private static final String TEX = "space-client-menu:made/" + Integer.toHexString("background".hashCode()) + "_" + "background".length();
    /** Draws the chosen background, or says it can't, and then the game's own view shows. While you zoom or drag it is drawn small and quick, and sharp right after. */
    public static boolean draw(GuiGraphicsExtractor g, int w, int h) {
        String c = choice(); if (c.equals("game")) { onScreen = null; shown = ""; return false; } var win = Minecraft.getInstance().getWindow(); boolean quick = System.currentTimeMillis() - changed < 220; int W = Math.clamp(win.getWidth(), 320, quick ? 640 : 1920), H = Math.max(1, Math.round(W * (float) h / w));
        int z = num("zoom", 100), x = num("x", 50), y = num("y", 50), d = num("dim", 0) & 3, b = num("blur", 0) & 3; String key = c + "|" + z + "|" + x + "|" + y + "|" + d + "|" + b + "|" + W + "x" + H;
        if (job != null && job.isDone()) { BufferedImage o; try { o = job.join(); } catch (RuntimeException e) { o = null; } job = null; if (o == null) failed = c; else { put("background", o); shown = jobKey; onScreen = c; } }
        if (!shown.equals(key) && !failed.equals(c) && job == null) {
            if (srcOf.equals(c) && quick) { put("background", compose(src, isScene(c), W, H, z, x, y, d, b)); shown = key; onScreen = c; }
            else { jobKey = key; job = java.util.concurrent.CompletableFuture.supplyAsync(() -> { BufferedImage i = srcOf.equals(c) ? src : load(c); if (i == null) return null; src = i; srcOf = c; return compose(i, isScene(c), W, H, z, x, y, d, b); }, Work.POOL); if (onScreen == null) try { job.join(); } catch (RuntimeException e) { /* shown as the game's own view */ } if (onScreen == null) return draw2(g, c, w, h); }
        }
        if (onScreen == null || failed.equals(c)) return false; Draw.pic(g, TEX, 0, 0, w, h); return true;
    }
    private static boolean draw2(GuiGraphicsExtractor g, String c, int w, int h) { BufferedImage o; try { o = job.join(); } catch (RuntimeException e) { o = null; } job = null; if (o == null) { failed = c; return false; } put("background", o); shown = jobKey; onScreen = c; Draw.pic(g, TEX, 0, 0, w, h); return true; }
    static void again() { failed = ""; }

    // ---- a sharp picture of each world and server, taken before the screen's texts are drawn
    public static long after = 8000; private static Object place; private static long next;
    public static void frame() {
        Minecraft mc = Minecraft.getInstance(); if (mc.level == null || mc.player == null) { place = null; return; } long t = System.currentTimeMillis(); if (place != mc.level) { place = mc.level; next = t + after; return; }
        if (t < next || mc.gui.screen() != null || mc.gui.overlay() != null || mc.player.isDeadOrDying() || Math.abs(mc.player.getXRot()) > 40) return; next = t + 600_000; var s = mc.getSingleplayerServer(); var d = mc.getCurrentServer();
        String c = s != null ? "world:" + s.getWorldPath(net.minecraft.world.level.storage.LevelResource.ROOT).toAbsolutePath().normalize().getFileName() : d != null ? "server:" + d.ip : null; if (c == null) return;
        net.minecraft.client.Screenshot.takeScreenshot(mc.gameRenderer.mainRenderTarget(), n -> { int w = n.getWidth(), h = n.getHeight(); int[] p = n.getPixels(); n.close(); java.util.concurrent.CompletableFuture.runAsync(() -> { try { BufferedImage b = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB); b.setRGB(0, 0, w, h, p, 0, w); if (w > 1920) b = scaled(b, 1920, 1920 * h / w, true); Files.createDirectories(PLACES); Path f = placeOf(c), k = f.resolveSibling(f.getFileName() + ".new"); ImageIO.write(b, "png", k.toFile()); Files.move(k, f, StandardCopyOption.REPLACE_EXISTING); if (srcOf.equals(c)) { srcOf = ""; shown = ""; } } catch (IOException e) { System.err.println("Space Client: could not save a picture of this place: " + e); } }, Work.POOL); });
    }

    // ---- the five worlds from the Space Client app, drawn here: sky top, sky bottom, planet, far hills, near ground, light on the ground
    private static final Map<String, int[]> LOOK = Map.of("moon", new int[]{0x070818, 0x2A2766, 0x6FA8FF, 0x4A4C78, 0x8D90B4, 0xC9CBE4}, "mars", new int[]{0x1A0A14, 0xB4512E, 0xF2C18A, 0x7A2E1E, 0xB24A28, 0xE88450}, "ice", new int[]{0x06142C, 0x3F8FC4, 0xD8F3FF, 0x4B8FBC, 0xA9DCF2, 0xF2FCFF}, "lava", new int[]{0x0C0508, 0x6E1A12, 0x4A2B34, 0x2A1216, 0x1B0C10, 0xFF7A1E}, "alien", new int[]{0x080A20, 0x3B1F78, 0x57E3B4, 0x2A2A66, 0x2C6B62, 0x7DF5C4});
    static BufferedImage scene(String name, int w, int h) {
        int[] c = LOOK.get(name); Random r = new Random(name.hashCode()); BufferedImage b = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB); Graphics2D g = b.createGraphics();
        for (int y = 0; y < h; y++) { g.setColor(new Color(Draw.mix(c[0], c[1], Math.min(1, (y / 6 * 6) / (h * .8f))) & 0xFFFFFF)); g.fillRect(0, y, w, 1); }
        for (int i = 0; i < w * h / 520; i++) { int v = 110 + r.nextInt(146); g.setColor(new Color(v, v, 255, 200)); int s = r.nextInt(14) == 0 ? 2 : 1; g.fillRect(r.nextInt(w), (int) (h * .72 * r.nextDouble() * r.nextDouble()), s, s); }
        for (int i = 0; i < 26; i++) { int s = h / 5 + r.nextInt(h / 3), x = (int) (w * (.05 + .9 * i / 26.0)) - s / 2, y = (int) (h * (.42 - .3 * i / 26.0) + r.nextGaussian() * h * .05) - s / 2; g.setPaint(new RadialGradientPaint(x + s / 2f, y + s / 2f, s / 2f, new float[]{0, 1}, new Color[]{new Color(c[2] >> 16 & 255, c[2] >> 8 & 255, c[2] & 255, 26), new Color(c[1] >> 16 & 255, c[1] >> 8 & 255, c[1] & 255, 0)})); g.fillRect(x, y, s, s); }
        int d = h / 3, px = w - d - w / 9, py = h / 9; Shape old = g.getClip(); g.setClip(new Ellipse2D.Float(px, py, d, d));
        for (int y = 0; y < d; y += 3) { g.setColor(new Color(Draw.mix(c[2], c[0], .1f + .5f * y / d + r.nextFloat() * .12f) & 0xFFFFFF)); g.fillRect(px, py + y, d, 3); }
        g.setColor(new Color(0, 0, 0, 90)); g.fill(new Ellipse2D.Float(px + d * .28f, py + d * .2f, d, d)); g.setClip(old);
        g.setStroke(new BasicStroke(2)); g.setColor(new Color(255, 255, 255, 110)); g.drawArc(px - d / 3, py + d / 2 - d / 9, d + d * 2 / 3, d / 4, 170, 200);
        hills(b, r, h * .6, h * .12, Draw.mix(c[3], c[1], .55f), Draw.mix(c[3], c[2], .3f) & 0xFFFFFF, 3); hills(b, r, h * .69, h * .1, c[3], Draw.mix(c[3], c[4], .4f) & 0xFFFFFF, 4); hills(b, r, h * .8, h * .06, c[4], c[5], 4);
        for (int i = 0; i < 26; i++) { int s = 4 + r.nextInt(14), x = r.nextInt(w), y = (int) (h * .87) + r.nextInt(Math.max(1, h / 8)); g.setColor(new Color(name.equals("lava") ? c[5] : Draw.mix(c[4], 0x000000, .28f) & 0xFFFFFF)); g.fillRect(x, y, s, Math.max(2, s / 4)); }
        for (int i = 0; i < 9; i++) {
            int x = r.nextInt(w), y = (int) (h * .8) + r.nextInt(Math.max(1, h / 14)), s = 8 + r.nextInt(18);
            if (name.equals("ice")) { g.setColor(new Color(0xD8F3FF)); g.fillPolygon(new int[]{x, x + s / 4, x + s / 2}, new int[]{y, y - s, y}, 3); g.setColor(new Color(0x7FC4E6)); g.fillPolygon(new int[]{x + s / 4, x + s / 4, x + s / 2}, new int[]{y - s, y, y}, 3); }
            else if (name.equals("alien")) { g.setColor(new Color(0xBFF7E2)); g.fillRect(x + s / 3, y - s, 3, s); g.setColor(new Color(i % 2 == 0 ? 0xE26BFF : 0x57E3B4)); g.fillRect(x - 1, y - s - 5, s * 2 / 3 + 5, 6); g.fillRect(x + 3, y - s - 8, s * 2 / 3 - 3, 3); }
        }
        if (name.equals("lava")) { int x = w / 5, y = (int) (h * .72); for (int k = 0; k < h / 4; k += 2) { g.setColor(new Color(0x2A1216)); g.fillRect(x - k, y - h / 4 + k, 26 + 2 * k, 2); } g.setColor(new Color(0xFF7A1E)); g.fillRect(x, y - h / 4, 26, 4); g.fillRect(x + 8, y - h / 4, 4, h / 6); for (int i = 0; i < 40; i++) g.fillRect(x + 13 + (int) (r.nextGaussian() * 20), y - h / 4 - r.nextInt(h / 7), 2, 2); }
        g.dispose(); return b;
    }
    private static void hills(BufferedImage b, Random r, double base, double tall, int c, int top, int step) {
        double p = r.nextDouble() * 6, q = r.nextDouble() * 6; for (int x = 0; x < b.getWidth(); x++) { int k = x / step * step, y0 = (int) (base - tall * (.6 * Math.sin(k * .016 + p) + .4 * Math.sin(k * .043 + q))) / step * step; for (int y = Math.max(0, y0); y < b.getHeight(); y++) b.setRGB(x, y, y < y0 + step ? top : Draw.mix(c, 0x000000, Math.min(.45f, (y - y0) / 260f)) & 0xFFFFFF); }
    }
}
