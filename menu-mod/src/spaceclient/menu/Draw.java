package spaceclient.menu;

import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.resources.Identifier;

public final class Draw {
    public static final String[] COLOR_NAMES = {"White", "Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Pink"};
    public static final int[] COLORS = {0xFFFFFFFF, 0xFFFF5C5C, 0xFFFF9A3C, 0xFFFFE05C, 0xFF5CE68A, 0xFF5CE1E6, 0xFF6C9BFF, 0xFFB18CFF, 0xFFFF8AD0};
    static final int PANEL = 0xE6101528, CARD = 0xF01C2340, CARD_HOT = 0xF0262F55, GREEN = 0xFF2BA866, OFF = 0xFF353C58, ACCENT = 0xFF7C5CFF, SOFT = 0xFFAAB3D0, WHITE = 0xFFFFFFFF;
    private Draw() { }

    /** A box with rounded corners. No pixel is drawn twice, so see-through colors stay even. */
    static void round(GuiGraphicsExtractor g, int x, int y, int w, int h, int c) {
        g.fill(x + 2, y, x + w - 2, y + 1, c); g.fill(x + 1, y + 1, x + w - 1, y + 2, c); g.fill(x, y + 2, x + w, y + h - 2, c);
        g.fill(x + 1, y + h - 2, x + w - 1, y + h - 1, c); g.fill(x + 2, y + h - 1, x + w - 2, y + h, c);
    }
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
        int w = 0; for (String s : l) w = Math.max(w, width(s));
        boolean bg = m.opt("Background") == 0; int c = m.color(), full = w + 21, h = l.size() * 14 + 2;
        return new Mod.Box(full, h, g -> { if (bg) g.fill(0, 0, full, h, 0x70000000); for (int i = 0; i < l.size(); i++) { int y = 2 + i * 14; pic(g, pics.get(i), 3, y, 12, 12); text(g, l.get(i), 18, y + 2, c); } });
    }
    /** Lines of text for the game screen, in the mod's own color. */
    static Mod.Box lines(Mod m, List<String> l) {
        if (l.isEmpty()) return null;
        int w = 0; for (String s : l) w = Math.max(w, width(s));
        boolean bg = m.opt("Background") == 0; int c = m.color(), full = w + 6, h = l.size() * 10 + 4;
        return new Mod.Box(full, h, g -> { if (bg) g.fill(0, 0, full, h, 0x70000000); int y = 3; for (String s : l) { text(g, s, 3, y, c); y += 10; } });
    }
}
