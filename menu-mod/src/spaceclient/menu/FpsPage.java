package spaceclient.menu;

import java.util.*;
import java.util.function.*;
import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ParticleStatus;

/** Everything about speed in one place: your FPS live, FPS Boost, and the video settings that cost the most. */
public class FpsPage extends Menu {
    private static final int H = 19; private record Line(String name, Supplier<String> now, Runnable next) { }
    private final List<Line> lines = new ArrayList<>(); private final List<Btn> shown = new ArrayList<>(); private int row, rows, top;
    public FpsPage(Screen back) { super(back, "FPS"); }
    @Override protected String here() { return "fps"; }

    // ---- how long each picture took, kept for the last few seconds
    private static final long[] TOOK = new long[4096]; private static final float[] PAST = new float[60]; private static int at, filled, part; private static long last, partAt; private static int avg, low;
    /** Called once for every picture. */
    public static void pulse() {
        long t = System.nanoTime(), d = t - last; last = t; if (d <= 0 || d > 1_000_000_000L) { partAt = t; part = 0; return; }
        TOOK[at] = d; at = at + 1 & 4095; if (filled < 4096) filled++; part++;
        if (t - partAt >= 250_000_000L) { System.arraycopy(PAST, 1, PAST, 0, PAST.length - 1); PAST[PAST.length - 1] = part * 1e9f / (t - partAt); partAt = t; part = 0; }
    }
    private static void sum() { int n = filled; if (n < 20) return; long[] l = Arrays.copyOf(TOOK, n); long all = 0; for (long v : l) all += v; Arrays.sort(l); avg = (int) (n * 1e9 / all); low = (int) (1e9 / l[Math.min(n - 1, n * 99 / 100)]); }
    public static int average() { sum(); return avg; }
    public static int slowest() { sum(); return low; }

    private static String words(String k) { return Component.translatable(k).getString(); }
    private static String onOff(boolean b) { return words(b ? "options.on" : "options.off"); }
    private static <T> T next(List<T> l, T now) { return l.get((l.indexOf(now) + 1) % l.size()); }
    private static int far(int now) { for (int v : new int[]{4, 5, 6, 8, 10, 12, 16}) if (v > now) return v; return 4; }
    private void flag(String k, OptionInstance<Boolean> o) { lines.add(new Line(words(k), () -> onOff(o.get()), () -> o.set(!o.get()))); }

    @Override protected void init() {
        frame(); Options o = minecraft.options; lines.clear(); shown.clear();
        lines.add(new Line(words("options.renderDistance"), () -> String.valueOf(o.renderDistance().get()), () -> o.renderDistance().set(far(o.renderDistance().get()))));
        lines.add(new Line(words("options.particles"), () -> o.particles().get().caption().getString(), () -> o.particles().set(next(List.of(ParticleStatus.values()), o.particles().get()))));
        lines.add(new Line(words("options.renderClouds"), () -> o.cloudStatus().get().caption().getString(), () -> o.cloudStatus().set(next(List.of(CloudStatus.values()), o.cloudStatus().get()))));
        lines.add(new Line(words("options.entityDistanceScaling"), () -> Math.round(o.entityDistanceScaling().get() * 100) + "%", () -> o.entityDistanceScaling().set(o.entityDistanceScaling().get() >= 1 ? .5 : o.entityDistanceScaling().get() + .25)));
        flag("options.entityShadows", o.entityShadows()); flag("options.ao", o.ambientOcclusion()); flag("options.vsync", o.enableVsync());
        int y = py + 86, n = Boost.LEVELS.length + 1, w = (cw - 6 - 4 * (n - 1)) / n; for (int i = 0; i < n; i++) { int k = i; tab(cx + i * (w + 4), y, w, i == 0 ? words("options.off") : Boost.LEVELS[i - 1], Boost.level() == i, () -> { if (k == 0) Boost.set(false); else { Boost.pick(k); Boost.set(true); } rebuildWidgets(); }); }
        top = y + 21; rows = Math.max(1, (py + ph - 8 - top) / H); fill();
    }
    private void fill() {
        for (Btn b : shown) removeWidget(b); shown.clear(); row = Math.clamp(row, 0, Math.max(0, lines.size() - rows));
        for (int k = row; k < Math.min(lines.size(), row + rows); k++) { Line l = lines.get(k); int y = top + (k - row) * H; Btn b = new Btn(cx, y, cw - 6, H - 2, l.name, (g, q, hot) -> { Draw.round(g, q.getX(), q.getY(), q.getWidth(), q.getHeight(), hot ? Draw.CARD_HOT : Draw.CARD); String v = l.now.get(); int vw = Draw.width(v); Draw.text(g, Draw.fit(l.name, q.getWidth() - vw - 22), q.getX() + 7, q.getY() + 5, Draw.WHITE); Draw.text(g, v, q.getX() + q.getWidth() - 7 - vw, q.getY() + 5, Draw.hot()); }, () -> { l.next.run(); minecraft.options.save(); }); shown.add(b); addRenderableWidget(b); }
    }
    private int wait;
    @Override public void tick() { super.tick(); if (wait-- <= 0) { sum(); wait = 9; } }
    private void card(GuiGraphicsExtractor g, int x, int w, String t, int v, int c) { Draw.round(g, x, py + 27, w, 27, Draw.CARD); Draw.text(g, Draw.fit(t, w - 10), x + 6, py + 31, Draw.SOFT); Draw.text(g, v > 0 ? String.format(Locale.ROOT, "%,d", v) : "-", x + 6, py + 42, c); }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        super.under(g, mx, my); Draw.text(g, "FPS", cx, py + 11, Draw.WHITE); int full = cw - 6, w = (full - 8) / 3; card(g, cx, w, say("fpsnow"), minecraft.getFps(), Draw.hot()); card(g, cx + w + 4, w, say("fpsaverage"), avg, Draw.WHITE); card(g, cx + 2 * w + 8, w, say("fpslow"), low, Draw.WHITE);
        int y = py + 58, h = 23; Draw.round(g, cx, y, full, h, Draw.CARD); float most = 1; for (float v : PAST) most = Math.max(most, v); int c = Draw.ACCENT; for (int i = 0; i < PAST.length; i++) { int a = cx + 3 + i * (full - 6) / PAST.length, b = cx + 3 + (i + 1) * (full - 6) / PAST.length, u = Math.round(PAST[i] / most * (h - 4)); if (u > 0) g.fill(a, y + h - 2 - u, Math.max(a + 1, b - 1), y + h - 2, c); }
        bar(g, px + pw - 6, top, rows * H - 2, row, rows, lines.size());
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}