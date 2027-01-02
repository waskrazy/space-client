package spaceclient.menu;

import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.resources.Identifier;

public final class Draw {
    public static final String[] COLOR_NAMES = {"White", "Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Pink"};
    public static final int[] COLORS = {0xFFFFFFFF, 0xFFFF5C5C, 0xFFFF9A3C, 0xFFFFE05C, 0xFF5CE68A, 0xFF5CE1E6, 0xFF6C9BFF, 0xFFB18CFF, 0xFFFF8AD0};
    static final int CARD = 0xF0171C38, CARD_HOT = 0xF0232B55, GREEN = 0xFF2BA866, OFF = 0xFF353C58, SOFT = 0xFFAAB3D0, WHITE = 0xFFFFFFFF, TILE = 0x9C0B0F22;
    static final String ROCKET = "space-client-menu:textures/gui/rocket.png";
    /** The colors a player can give the menus. */
    static final int[] THEMES = {0xFF7C5CFF, 0xFF2F7BFF, 0xFF12A594, 0xFFE5662E, 0xFFDB3F8C, 0xFFB98912};
    static int ACCENT = THEMES[Math.clamp(Conf.num(Conf.shared("accent", ""), 0), 0, THEMES.length - 1)];
    static void theme(int n) { ACCENT = THEMES[n]; Conf.share("accent", String.valueOf(n)); }
    static int hot() { return mix(ACCENT, 0xFFFFFFFF, .18f); }
    private Draw() { }

    /** A box with rounded corners. No pixel is drawn twice, so see-through colors stay even. */
    static void round(GuiGraphicsExtractor g, int x, int y, int w, int h, int c) {
        g.fill(x + 2, y, x + w - 2, y + 1, c); g.fill(x + 1, y + 1, x + w - 1, y + 2, c); g.fill(x, y + 2, x + w, y + h - 2, c);
        g.fill(x + 1, y + h - 2, x + w - 1, y + h - 1, c); g.fill(x + 2, y + h - 1, x + w - 2, y + h, c);
    }
    /** The glass every menu stands on: dark blue that gets darker, a thin edge with some of the accent color, and a few quiet stars. */
    static void panel(GuiGraphicsExtractor g, int x, int y, int w, int h) {
        int a = 0xF2171C3C, b = 0xF2080B1A, e = 0x50AEB9F0; g.fill(x + 2, y, x + w - 2, y + 1, a); g.fill(x + 1, y + 1, x + w - 1, y + 2, a); g.fillGradient(x, y + 2, x + w, y + h - 2, a, b); g.fill(x + 1, y + h - 2, x + w - 1, y + h - 1, b); g.fill(x + 2, y + h - 1, x + w - 2, y + h, b);
        long t = System.currentTimeMillis() / 40; for (int i = 0, n = Math.min(60, w * h / 2600); i < n; i++) { int c = (int) (55 + 45 * Math.sin((t + i * 37) * .05)); g.fill(x + 5 + (i * 7919 + 131) % Math.max(1, w - 10), y + 5 + (i * 4801 + 77) % Math.max(1, h - 10), x + 6 + (i * 7919 + 131) % Math.max(1, w - 10), y + 6 + (i * 4801 + 77) % Math.max(1, h - 10), c << 24 | 0xC9D4FF); }
        g.fill(x + 2, y, x + w - 2, y + 1, e); g.fill(x + 2, y + h - 1, x + w - 2, y + h, e); g.fill(x, y + 2, x + 1, y + h - 2, e); g.fill(x + w - 1, y + 2, x + w, y + h - 2, e); g.fill(x + w / 4, y, x + w - w / 4, y + 1, ACCENT);
    }
    /** An on and off switch, 19 by 9. */
    static void flip(GuiGraphicsExtractor g, int x, int y, boolean on, boolean hot) { int c = on ? ACCENT : 0xFF3A4264; round(g, x, y, 19, 9, hot ? mix(c, 0xFFFFFFFF, .2f) : c); int k = on ? x + 11 : x + 1; g.fill(k, y + 2, k + 7, y + 7, WHITE); g.fill(k + 1, y + 1, k + 6, y + 8, WHITE); }
    /** The rocket with SPACE CLIENT beside it, 14 high. */
    private static final net.minecraft.network.chat.Component SPACE = net.minecraft.network.chat.Component.literal("SPACE").withStyle(net.minecraft.ChatFormatting.BOLD);
    /** How much bigger the logo in the corner is: twice, or less when the hotbar would be in the way. */
    static float markSize(int screen, boolean hotbar) { float room = (hotbar ? screen / 2f - 102 : screen / 3f) / markWidth(); return Math.clamp((float) Math.floor(room * 4) / 4, 1, 2); }
    static void mark(GuiGraphicsExtractor g, int x, int y, float k) { g.pose().pushMatrix(); g.pose().translate(x, y); g.pose().scale(k, k); mark(g, 0, 0); g.pose().popMatrix(); }
    static int markWidth() { return 17 + Minecraft.getInstance().font.width(SPACE) + 4 + width("CLIENT"); }
    static void mark(GuiGraphicsExtractor g, int x, int y) { var f = Minecraft.getInstance().font; pic(g, ROCKET, x, y, 14, 14); g.text(f, SPACE, x + 17, y + 4, WHITE, true); g.text(f, "CLIENT", x + 21 + f.width(SPACE), y + 4, 0xFFC4CBE6, true); }
    static int mix(int a, int b, float t) { int r = 0; for (int k = 0; k < 32; k += 8) { int p = a >>> k & 255, q = b >>> k & 255; r |= Math.round(p + (q - p) * t) << k; } return r; }
    /** A bar that fades from one color to another, left to right. */
    static void glow(GuiGraphicsExtractor g, int x, int y, int w, int h, int a, int b) {
        for (int i = 0; i < w; i += 2) { int cut = i == 0 || i + 2 >= w ? 2 : 0; g.fill(x + i, y + cut, Math.min(x + i + 2, x + w), y + h - cut, mix(a, b, i / (float) w)); }
    }
    static void pic(GuiGraphicsExtractor g, String path, int x, int y, int w, int h) {
        Identifier id = path.indexOf(':') < 0 ? Identifier.withDefaultNamespace("textures/" + path + ".png") : Identifier.parse(path);
        g.blit(id, x, y, x + w, y + h, 0, 1, 0, 1);
    }
    static void text(GuiGraphicsExtractor g, String s, int x, int y, int c) { g.text(Minecraft.getInstance().font, s, x, y, c, true); }
    static void mid(GuiGraphicsExtractor g, String s, int x, int y, int c) { g.centeredText(Minecraft.getInstance().font, s, x, y, c); }
    static int width(String s) { return Minecraft.getInstance().font.width(s); }
    static String fit(String s, int w) { return width(s) <= w ? s : Minecraft.getInstance().font.plainSubstrByWidth(s, w - width("...")) + "..."; }
    private static final int[][] HEART = {{1, 0, 3}, {5, 0, 3}, {0, 1, 9}, {0, 2, 9}, {1, 3, 7}, {2, 4, 5}, {3, 5, 3}, {4, 6, 1}};
    static void heart(GuiGraphicsExtractor g, int x, int y, int c) { for (int[] r : HEART) g.fill(x + r[0], y + r[1], x + r[0] + r[2], y + r[1] + 1, c); }
    /** The same with a picture in front of each line. */
    static Mod.Box lines(Mod m, List<String> l, List<String> pics) {
        if (l.isEmpty() || pics == null) return lines(m, l);
        return box(m, l, pics);
    }
    /** Lines of text for the game screen, in the mod's own color. */
    static Mod.Box lines(Mod m, List<String> l) {
        if (l.isEmpty()) return null;
        return box(m, l, null);
    }
    private record Bit(String s, int x, int y, int c) { }
    /** A rounded tile with a strip of the accent color. Numbers stand out, the words beside them are softer. Measured once, so drawing it costs little. */
    private static Mod.Box box(Mod m, List<String> l, List<String> pics) {
        boolean bg = m.opt("Background") == 0; int c = m.color(), dim = mix(c, 0xFF8C96C0, .5f), left = pics == null ? 6 : 20, step = pics == null ? 10 : 14, w = 0; List<Bit> bits = new java.util.ArrayList<>();
        for (int i = 0; i < l.size(); i++) { String s = l.get(i); int y = (pics == null ? 3 : 4) + i * step, x = left; boolean any = digit(s); for (String p : s.split("(?<= )")) { bits.add(new Bit(p, x, y, !any || digit(p) ? c : dim)); x += width(p); } w = Math.max(w, x); }
        int full = w + 4, h = l.size() * step + (pics == null ? 4 : 2); return new Mod.Box(full, h, g -> { if (bg) { round(g, 0, 0, full, h, TILE); g.fill(0, 2, 2, h - 2, ACCENT); } if (pics != null) for (int i = 0; i < pics.size(); i++) pic(g, pics.get(i), 5, 2 + i * 14, 12, 12); for (Bit b : bits) text(g, b.s, b.x, b.y, b.c); });
    }
    private static boolean digit(String s) { for (int i = 0; i < s.length(); i++) if (Character.isDigit(s.charAt(i))) return true; return false; }
}
