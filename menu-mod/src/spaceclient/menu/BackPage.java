package spaceclient.menu;

import java.awt.image.BufferedImage;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;

/** Choose what stands behind the start screen, and see it at once: a space world, a photo, one of your worlds, or a server. Scroll to zoom, drag to move. */
public class BackPage extends Page {
    private static final int TW = 88, TH = 50, GAP = 7, PANEL = 116; private static final String[] SOFTER = {"0%", "25%", "50%", "75%"};
    private static int tab = -1; private final Map<String, BufferedImage> made = new ConcurrentHashMap<>(); private final Map<String, String> pics = new HashMap<>(); private final Set<String> asked = new HashSet<>(); private final List<Btn> tiles = new ArrayList<>();
    private List<String> list = List.of(); private int first, top; private boolean moving; private String note = "";
    public BackPage(Screen back) { super(back, Component.literal("Background")); Recent.load(); if (tab < 0) tab = Pics.tabOf(Pics.choice()); look(); }
    private void look() {
        List<String> l = new ArrayList<>(); if (tab == 0) { l.add("game"); l.addAll(List.of(Pics.SCENES)); } else if (tab == 1) for (Path p : Pics.photos()) l.add(p.toString()); else if (tab == 2) for (Recent.Item i : Recent.worlds) l.add("world:" + i.world.getLevelId()); else for (Recent.Item i : Recent.servers) l.add("server:" + i.server.ip); list = l;
        for (String c : l) if (!c.equals("game") && asked.add(c)) CompletableFuture.runAsync(() -> { BufferedImage b = Pics.load(c); if (b != null) made.put(c, Pics.compose(b, Pics.isScene(c), 176, 100, 100, 50, 50, 0, 0)); }, Work.POOL);
    }
    public List<String> choices() { return list; }
    public void tab(int n) { tab = n; first = 0; note = ""; look(); rebuildWidgets(); }
    @Override protected void init() {
        top = height - PANEL; tiles.clear(); String[] t = {say("space"), say("photos"), say("worlds"), Component.translatable("menu.multiplayer").getString()}; int w = Math.min(96, (width - 20) / 4), x = (width - 4 * w) / 2;
        for (int i = 0; i < 4; i++) { int k = i; addRenderableWidget(new Btn(x + i * w + 2, top + 6, w - 4, 16, t[i], (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 16, tab == k ? Draw.ACCENT : hot ? 0x60FFFFFF : 0x28FFFFFF); Draw.mid(g, Draw.fit(b.label(), b.getWidth() - 6), b.getX() + b.getWidth() / 2, b.getY() + 4, Draw.WHITE); }, () -> tab(k))); }
        int y = height - 24, all = 18 + 74 + 18 + 4 * 74 + 5 * 4; float f = Math.min(1, (width - 16) / (float) all); int bw = (int) (74 * f); x = (width - (int) (all * f)) / 2;
        addRenderableWidget(new Btn(x, y, 18, 18, "-", Btn::plain, () -> Pics.zoom(-1))); x += 20;
        addRenderableWidget(new Btn(x, y, bw, 18, say("zoom"), words(() -> say("zoom") + " " + Pics.num("zoom", 100) + "%"), Pics::reset)); x += bw + 2;
        addRenderableWidget(new Btn(x, y, 18, 18, "+", Btn::plain, () -> Pics.zoom(1))); x += 22;
        for (String k : new String[]{"dim", "blur"}) { addRenderableWidget(new Btn(x, y, bw, 18, say(k), words(() -> say(k) + " " + SOFTER[Pics.num(k, 0) & 3]), () -> Pics.set(k, Pics.num(k, 0) + 1 & 3))); x += bw + 4; }
        addRenderableWidget(new Btn(x, y, bw, 18, say("resetview"), Btn::plain, Pics::reset)); addRenderableWidget(new Btn(x + bw + 4, y, bw, 18, say("done"), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 18, hot ? 0xFF37C47B : Draw.GREEN); Draw.mid(g, b.label(), b.getX() + b.getWidth() / 2, b.getY() + 5, Draw.WHITE); }, this::onClose));
        int c = list.indexOf(Pics.choice()); if (c >= 0) first = c - fits() / 2; fill();
    }
    private static Btn.Look words(java.util.function.Supplier<String> s) { return (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 18, hot ? 0xF03A4576 : 0xE01C2340); Draw.mid(g, Draw.fit(s.get(), b.getWidth() - 4), b.getX() + b.getWidth() / 2, b.getY() + 5, Draw.WHITE); }; }
    private int fits() { return Math.max(1, (width - 40 + GAP) / (TW + GAP)); }
    private void fill() {
        for (Btn b : tiles) removeWidget(b); tiles.clear(); int n = fits(); first = Math.clamp(first, 0, Math.max(0, list.size() - n)); int shown = Math.min(n, list.size()), x = (width - shown * (TW + GAP) + GAP) / 2;
        for (int i = 0; i < shown; i++) { String c = list.get(first + i); Btn b = new Btn(x + i * (TW + GAP), top + 28, TW, TH, Pics.name(c), (g, k, hot) -> tile(g, k, c, hot), () -> { Pics.choose(c); note = Pics.small(c) ? say("playonce") : ""; }); tiles.add(b); addRenderableWidget(b); }
        if (first > 0) arrow(4, "<", -n); if (first + n < list.size()) arrow(width - 18, ">", n);
    }
    private void arrow(int x, String t, int by) { Btn b = new Btn(x, top + 28, 14, TH, t, Btn::plain, () -> { first += by; fill(); }); tiles.add(b); addRenderableWidget(b); }
    private void tile(GuiGraphicsExtractor g, Btn b, String c, boolean hot) {
        BufferedImage m = made.remove(c); if (m != null) pics.put(c, Pics.put("tile/" + c, m)); int x = b.getX(), y = b.getY(); boolean on = Pics.choice().equals(c); if (on || hot) Draw.round(g, x - 2, y - 2, TW + 4, TH + 4, on ? Draw.ACCENT : 0xFF8A95C4);
        if (pics.containsKey(c)) Draw.pic(g, pics.get(c), x, y, TW, TH); else { g.fill(x, y, x + TW, y + TH, 0xFF25305C); if (c.equals("game")) Draw.pic(g, "block/grass_block_side", x + TW / 2 - 12, y + 6, 24, 24); else Draw.mid(g, Draw.fit(Pics.name(c), 14), x + TW / 2, y + 15, Draw.SOFT); }
        g.fillGradient(x, y + TH - 22, x + TW, y + TH, 0x00060814, 0xE0060814); Draw.mid(g, Draw.fit(Pics.name(c), TW - 6), x + TW / 2, y + TH - 11, Draw.WHITE);
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Pics.draw(g, width, height); g.fillGradient(0, 0, width, 40, 0xA0080A18, 0x00080A18); Draw.mid(g, say("background"), width / 2, 7, Draw.WHITE); String t = !note.isEmpty() ? note : say(tab == 1 ? "dropphoto" : "dragzoom"); Draw.mid(g, Draw.fit(t, width - 12), width / 2, 20, 0xFFD3DAF4);
        g.fill(0, top, width, height, 0xF20E1224); g.fill(0, top, width, top + 1, 0x60B9C4F0); if (list.isEmpty()) Draw.mid(g, Draw.fit(say(tab == 1 ? "nophotos" : tab == 2 ? "noworlds" : "noservers2"), width - 12), width / 2, top + 48, Draw.SOFT);
    }
    @Override public void onClose() { Pics.save(); super.onClose(); }
    @Override public void onFilesDrop(List<Path> files) { boolean ok = false; for (Path p : files) ok |= Pics.take(p); tab(1); note = ok ? "" : say("badphoto"); }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { if (y < top) Pics.zoom(v > 0 ? 1 : -1); else { first += v > 0 ? -1 : 1; fill(); } } return true; }
    @Override public boolean mouseClicked(MouseButtonEvent e, boolean twice) { moving = e.y() < top; return super.mouseClicked(e, twice) || moving; }
    @Override public boolean mouseDragged(MouseButtonEvent e, double dx, double dy) { if (!moving) return super.mouseDragged(e, dx, dy); Pics.move(dx / width, dy / height); return true; }
}