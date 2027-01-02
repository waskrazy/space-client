package spaceclient.menu;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import net.minecraft.network.chat.Component;

/** The frame around Mods and Looks: one panel, with every place you can go on the left. */
public abstract class Menu extends Page {
    protected int px, py, pw, ph, cx, cw; private int nav;
    protected Menu(Screen back, String title) { super(back, Component.literal(title)); }
    protected abstract String here();
    /** Where closing the whole menu leads, also from a page inside a page. */
    protected Screen root() { return back; }
    protected void frame() {
        pw = Math.min(width - 12, 640); ph = Math.min(height - 12, 372); px = (width - pw) / 2; py = (height - ph) / 2; nav = pw < 400 ? 26 : 96; cx = px + nav + 10; cw = px + pw - 10 - cx;
        List<Object[]> l = new ArrayList<>(); // key, words, picture, what it does
        l.add(new Object[]{"mods", "Mods", "item/firework_rocket", (Runnable) () -> open(new ModsPage(root()))}); l.add(new Object[]{"mymods", say("mymods"), "item/bundle", (Runnable) () -> open(new MyModsPage(root()))}); l.add(new Object[]{"looks", say("looks"), "item/leather_chestplate", (Runnable) () -> open(new LooksPage(root()))});
        l.add(new Object[]{"fps", "FPS", "block/redstone_torch", (Runnable) () -> open(new FpsPage(root()))}); l.add(new Object[]{"packs", say("packs"), "item/painting", (Runnable) () -> open(new PacksPage(this))});
        if (minecraft.level == null) l.add(new Object[]{"servers", say("serverlist"), "item/nether_star", (Runnable) () -> open(new ServersPage(this))}); else l.add(new Object[]{"ways", "Waypoints", "item/ender_eye", (Runnable) () -> open(new Ways(this))});
        l.add(new Object[]{"options", Component.translatable("menu.options").getString().replace("...", "").replace("\u2026", ""), "item/comparator", (Runnable) () -> open(new OptionsScreen(this, minecraft.options))});

        int y = py + 34, h = Math.min(22, (ph - 66) / 9); for (Object[] o : l) { spot(px + 6, y, nav - 2, h, (String) o[1], (String) o[2], o[0].equals(here()), (Runnable) o[3]); y += h + 3; }
        int dy = py + ph - h - 24; if (nav > 30 && dy > y + 2) for (int i = 0; i < Draw.THEMES.length; i++) { int n = i; Btn dot = new Btn(px + 10 + i * 14, dy, 11, 11, say("themecolor") + " " + (i + 1), (g, b, hot) -> { if (hot || Draw.ACCENT == Draw.THEMES[n]) Draw.round(g, b.getX() - 1, b.getY() - 1, 13, 13, Draw.WHITE); Draw.round(g, b.getX(), b.getY(), 11, 11, Draw.THEMES[n]); }, () -> Draw.theme(n)); dot.setTooltip(net.minecraft.client.gui.components.Tooltip.create(Component.literal(say("themecolor")))); addRenderableWidget(dot); }
        Btn move = spot(px + 6, py + ph - h - 6, nav - 2, h, say("move"), "item/arrow", false, () -> open(new MovePage(this))); move.active = minecraft.player != null && minecraft.level != null;
        addRenderableWidget(new Btn(px + pw - 22, py + 7, 15, 15, say("done"), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), 15, 15, hot ? 0xFFE5484D : Draw.OFF); for (int i = 0; i < 7; i++) { g.fill(b.getX() + 4 + i, b.getY() + 4 + i, b.getX() + 5 + i, b.getY() + 5 + i, -1); g.fill(b.getX() + 10 - i, b.getY() + 4 + i, b.getX() + 11 - i, b.getY() + 5 + i, -1); } }, this::onClose));
    }
    private Btn spot(int x, int y, int w, int h, String t, String pic, boolean on, Runnable r) {
        Btn b = new Btn(x, y, w, h, t, (g, k, hot) -> {
            if (on) { Draw.glow(g, x, y, w, h, Draw.ACCENT, Draw.mix(Draw.ACCENT, 0xFF12162E, .7f)); g.fill(x - 3, y + 3, x - 1, y + h - 3, Draw.WHITE); } else if (hot) Draw.round(g, x, y, w, h, Draw.CARD_HOT); Draw.pic(g, pic, x + 5, y + (h - 14) / 2, 14, 14); if (nav > 30) Draw.text(g, Draw.fit(t, w - 27), x + 23, y + (h - 8) / 2, k.active ? Draw.WHITE : 0xFF6A7290);
        }, r); if (nav <= 30) b.setTooltip(net.minecraft.client.gui.components.Tooltip.create(Component.literal(t))); return addRenderableWidget(b);
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.panel(g, px, py, pw, ph); Draw.round(g, px + 1, py + 1, nav + 4, ph - 2, 0x80060818); Draw.pic(g, Draw.ROCKET, px + 7, py + 7, 18, 18);
        if (nav > 30) { Draw.text(g, "SPACE", px + 27, py + 7, Draw.WHITE); Draw.text(g, "CLIENT", px + 27, py + 17, Draw.hot()); }
        if (Purse.ready()) { String o = String.format(Locale.ROOT, "%,d", Purse.orbs()); int x = px + pw - 32 - Draw.width(o); orb(g, x - 12, py + 11); Draw.text(g, o, x, py + 11, Draw.WHITE); }
    }
    static void orb(GuiGraphicsExtractor g, int x, int y) {
        g.fill(x + 2, y, x + 6, y + 8, 0xFF5CC4A2); g.fill(x + 1, y + 1, x + 7, y + 7, 0xFF5CC4A2); g.fill(x, y + 2, x + 8, y + 6, 0xFF5CC4A2); g.fill(x + 5, y + 4, x + 7, y + 7, 0xFF3C9379); g.fill(x + 3, y + 6, x + 6, y + 8, 0xFF3C9379); g.fill(x + 2, y + 1, x + 4, y + 3, 0xFFE2FFF4);
        g.fill(x - 2, y + 6, x + 1, y + 7, 0xFFFFD35A); g.fill(x + 1, y + 5, x + 4, y + 6, 0xFFFFD35A); g.fill(x + 4, y + 4, x + 6, y + 5, 0xFFFFD35A); g.fill(x + 6, y + 3, x + 8, y + 4, 0xFFFFD35A); g.fill(x + 8, y + 2, x + 10, y + 3, 0xFFFFD35A);
    }
    protected Btn tab(int x, int y, int w, String t, boolean on, Runnable r) { return addRenderableWidget(new Btn(x, y, w, 15, t, (g, b, hot) -> { Draw.round(g, x, y, w, 15, on ? Draw.ACCENT : hot ? 0xF03A4576 : 0xFF1C2340); Draw.mid(g, Draw.fit(t, w - 4), x + w / 2, y + 4, Draw.WHITE); }, r)); }
    static void bar(GuiGraphicsExtractor g, int x, int top, int h, int row, int rows, int total) { if (total <= rows) return; int b = Math.max(12, h * rows / total), y = top + (h - b) * row / (total - rows); g.fill(x, top, x + 2, top + h, 0xFF1C2340); g.fill(x, y, x + 2, y + b, Draw.ACCENT); }
}