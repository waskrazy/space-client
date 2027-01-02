package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.network.chat.Component;

/** The settings of one mod, inside the same window as the mods: switches, colors, and choices next to each other. */
public class ModPage extends Menu {
    private static final int STEP = 22; private static final Set<String> YES = Set.of("On", "Show", "Yes", "Play");
    private final Mod m; private Opt waiting; private int row, rows, top, total; private final List<Btn> list = new ArrayList<>();
    public ModPage(Screen back, Mod m) { super(back, m.name); this.m = m; }
    @Override public void onClose() { open(back); }
    @Override protected Screen root() { return back instanceof Menu b ? b.root() : back; }
    @Override protected String here() { return "mods"; }
    private boolean preview() { return m.hud != null && ph >= 240; }

    @Override protected void init() {
        frame(); list.clear(); top = py + (preview() ? 112 : 76); rows = Math.max(1, (py + ph - 22 - top) / STEP);
        addRenderableWidget(new Btn(cx, py + 7, 15, 15, Component.translatable("gui.back").getString(), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), 15, 15, hot ? Draw.ACCENT : Draw.OFF); for (int i = 0; i < 4; i++) { g.fill(b.getX() + 5 + i, b.getY() + 7 - i, b.getX() + 7 + i, b.getY() + 8 - i, -1); g.fill(b.getX() + 5 + i, b.getY() + 7 + i, b.getX() + 7 + i, b.getY() + 8 + i, -1); } }, this::onClose));
        addRenderableWidget(new Btn(cx + cw - 78, py + 36, 76, 18, m.name, Btn.toggle(m), () -> m.on(!m.on()))); fill();
    }
    private void fill() {
        for (Btn b : list) removeWidget(b); list.clear(); List<Opt> all = new ArrayList<>(m.opts); all.add(m.toggle); total = all.size() + (m.hud == null ? 0 : 1); row = Math.clamp(row, 0, Math.max(0, total - rows));
        for (int i = row; i < Math.min(total, row + rows); i++) { int y = top + (i - row) * STEP; if (i < all.size()) option(all.get(i), y); else { line(y, say("place"), List.of(), (g, b, hot) -> right(g, say(Conf.get(m.id + ".at") == null ? "auto" : "reset"), b, 0xFF9DB4FF), () -> Conf.set(m.id + ".at", null)); } }
    }
    private void put(Btn b) { list.add(b); addRenderableWidget(b); }
    /** One line. The small buttons on it come first, so they get the click. */
    private void line(int y, String label, List<Btn> small, Btn.Look control, Runnable press) {
        for (Btn b : small) put(b); int w = cw - 6;
        put(new Btn(cx, y, w, STEP - 3, label, (g, b, hot) -> { boolean over = hot || small.stream().anyMatch(k -> k.lit()); Draw.round(g, cx, y, w, STEP - 3, over ? Draw.CARD_HOT : Draw.CARD); Draw.text(g, Draw.fit(label, w / 2), cx + 8, y + 6, Draw.WHITE); control.draw(g, b, hot); }, press));
    }
    private void right(GuiGraphicsExtractor g, String s, Btn b, int c) { Draw.text(g, s, b.getX() + b.getWidth() - 8 - Draw.width(s), b.getY() + 6, c); }
    private void option(Opt o, int y) {
        int end = cx + cw - 12; String name = o.label();
        if (o.key() != null) { line(y, name, List.of(), (g, b, hot) -> { String s = waiting == o ? say("press") : o.shown(); int w = Math.max(40, Draw.width(s) + 12); Draw.round(g, end - w, y + 3, w, 13, waiting == o ? Draw.ACCENT : 0xFF2B3358); Draw.mid(g, s, end - w / 2, y + 6, Draw.WHITE); }, () -> waiting = o); return; }
        String[] v = o.values(); Runnable next = () -> o.set().accept((o.get().getAsInt() + 1) % v.length); List<Btn> small = new ArrayList<>();
        if (v.length == 1) { line(y, name, small, (g, b, hot) -> { int w = Draw.width(v[0]) + 16; Draw.round(g, end - w, y + 3, w, 13, hot ? Draw.hot() : Draw.ACCENT); Draw.mid(g, v[0], end - w / 2, y + 6, Draw.WHITE); }, next); return; }
        if (v.length == 2 && YES.contains(v[0])) { line(y, name, small, (g, b, hot) -> Draw.flip(g, end - 19, y + 5, o.get().getAsInt() == 0, hot), next); return; }
        if (Arrays.equals(v, Draw.COLOR_NAMES)) {
            int x = end - v.length * 13 + 2; for (int i = 0; i < v.length; i++) { int n = i; small.add(new Btn(x + i * 13, y + 4, 11, 11, name + ": " + v[i], (g, b, hot) -> { }, () -> o.set().accept(n))); }
            line(y, name, small, (g, b, hot) -> { for (int i = 0; i < small.size(); i++) { Btn k = small.get(i); boolean on = o.get().getAsInt() == i; if (on || k.lit()) Draw.round(g, k.getX() - 1, k.getY() - 1, 13, 13, on ? Draw.WHITE : 0xFF7A84A8); if (on) Draw.round(g, k.getX(), k.getY(), 11, 11, 0xFF10142E); Draw.round(g, k.getX() + (on ? 1 : 0), k.getY() + (on ? 1 : 0), on ? 9 : 11, on ? 9 : 11, Draw.COLORS[i]); } }, next); return;
        }
        int full = 0; for (String s : v) full += Draw.width(s) + 12;
        if (full <= (cw - 20) * 3 / 5 && full + Draw.width(name) + 30 < cw) {
            int x = end - full; for (int i = 0; i < v.length; i++) { int n = i, w = Draw.width(v[i]) + 12; small.add(new Btn(x, y + 3, w, 13, name + ": " + v[i], (g, b, hot) -> { }, () -> o.set().accept(n))); x += w; }
            int from = end - full; line(y, name, small, (g, b, hot) -> { Draw.round(g, from - 1, y + 2, end - from + 2, 15, 0xFF10142E); for (int i = 0; i < small.size(); i++) { Btn k = small.get(i); boolean on = o.get().getAsInt() == i; if (on || k.lit()) Draw.round(g, k.getX(), y + 3, k.getWidth(), 13, on ? Draw.ACCENT : 0xFF2B3358); Draw.mid(g, v[i], k.getX() + k.getWidth() / 2, y + 6, on ? Draw.WHITE : Draw.SOFT); } }, next); return;
        }
        int wide = 0; for (String s : v) wide = Math.max(wide, Draw.width(s)); int mid = Math.min(wide + 10, cw / 2 - 34), x = end - mid - 30; // too many to stand next to each other: one step at a time
        small.add(new Btn(x, y + 3, 14, 13, name + ": -", (g, b, hot) -> { }, () -> o.set().accept((o.get().getAsInt() + v.length - 1) % v.length))); small.add(new Btn(end - 14, y + 3, 14, 13, name + ": +", (g, b, hot) -> { }, next));
        line(y, name, small, (g, b, hot) -> { for (int i = 0; i < 2; i++) { Btn k = small.get(i); Draw.round(g, k.getX(), y + 3, 14, 13, k.lit() ? Draw.ACCENT : 0xFF2B3358); Draw.mid(g, i == 0 ? "<" : ">", k.getX() + 7, y + 6, Draw.WHITE); } int n = o.get().getAsInt(); Draw.mid(g, Draw.fit(v[n], mid), x + 15 + mid / 2, y + 6, Draw.WHITE); }, next);
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        super.under(g, mx, my); Draw.text(g, Draw.fit(m.name, cw - 100), cx + 21, py + 11, Draw.WHITE); Draw.round(g, cx, py + 30, cw - 6 + 4, 40, 0x90141931); Draw.pic(g, m.icon, cx + 7, py + 37, 26, 26);
        var l = font.split(Component.literal(m.text), cw - 130); int y = py + 50 - Math.min(3, l.size()) * 5; for (int i = 0; i < Math.min(3, l.size()); i++) { g.text(font, l.get(i), cx + 42, y, Draw.SOFT, false); y += 10; }
        if (preview()) { Mod.Box b = minecraft.player == null || minecraft.level == null ? null : m.hud.apply(m); if (b == null) b = Draw.lines(m, List.of(ModsPage.SAMPLE.getOrDefault(m.id, m.name))); Draw.round(g, cx, py + 74, cw - 2, 33, 0xFF0B0E20); float k = Math.min(m.scale(), Math.min(27f / b.h(), (cw - 12f) / b.w())); g.pose().pushMatrix(); g.pose().translate(cx + (cw - 2 - b.w() * k) / 2, py + 74 + (33 - b.h() * k) / 2); g.pose().scale(k, k); b.draw().accept(g); g.pose().popMatrix(); }
        bar(g, px + pw - 6, top, rows * STEP - 3, row, rows, total);
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { int old = row; if (v != 0) { row = Math.clamp(row + (v > 0 ? -1 : 1), 0, Math.max(0, total - rows)); if (row != old) fill(); } return true; }
    @Override public boolean keyPressed(KeyEvent e) {
        if (waiting == null) return super.keyPressed(e);
        if (e.key() == InputConstants.KEY_ESCAPE) waiting.bind(0, say("none")); else waiting.bind(e.key(), InputConstants.getKey(e).getDisplayName().getString());
        waiting = null; return true;
    }
}