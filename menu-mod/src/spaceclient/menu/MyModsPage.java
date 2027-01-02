package spaceclient.menu;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/** The mods in this instance: turn them on or off, or add new ones, without leaving the game. */
public class MyModsPage extends Menu {
    private static final int ROW = 28, STEP = 30; private static final int[] TILES = {0xFF7C5CFF, 0xFF3B8FF0, 0xFF2BA866, 0xFFD9772B, 0xFFC2477F, 0xFF2A9DA8};
    private final List<Btn> shown = new ArrayList<>(); private final List<Own.Found> found = new ArrayList<>(); private final Map<String, String> state = new HashMap<>();
    private boolean adding, loading, more = true; private String find = "", problem = "", note = ""; private int row, rows, top, offset, turn, pause = -1;
    public MyModsPage(Screen back) { super(back, "My Mods"); Own.scan(this::fill); }
    @Override protected String here() { return "mymods"; }
    public List<Own.Found> found() { return found; }
    public String state(String id) { return state.getOrDefault(id, ""); }
    public String problem() { return problem; }
    public String note() { return note; }

    @Override protected void init() {
        frame(); shown.clear(); top = py + 46; rows = Math.max(1, (ph - 46 - 26) / ROW);
        int title = Draw.width(say("mymods")) + 8, sw = Math.clamp(cw - title - 78, 50, 150); EditBox box = new EditBox(font, cx + title, py + 6, sw, 16, Component.literal(say("search"))); box.setMaxLength(60); box.setValue(find); box.setHint(Component.literal(say("search")));
        box.setResponder(s -> { if (s.equals(find)) return; find = s; row = 0; if (adding) pause = 8; else fill(); }); addRenderableWidget(box);
        String a = say("modsin"), b = say("modsadd"); int wa = Math.min(Draw.width(a) + 14, cw / 2 - 2), wb = Math.min(Draw.width(b) + 14, cw / 2 - 2); tab(cx, py + 27, wa, a, !adding, () -> go(false)); tab(cx + wa + 4, py + 27, wb, b, adding, () -> go(true)); fill();
    }
    private void go(boolean add) { if (adding == add) return; adding = add; find = ""; note = ""; row = 0; pause = -1; if (add) load(true); rebuildWidgets(); }
    private void load(boolean fresh) {
        if (fresh) { turn++; offset = 0; more = true; found.clear(); } else if (loading || !more) return;
        loading = true; problem = ""; int mine = turn, from = offset; String q = find.trim(); var game = minecraft == null ? net.minecraft.client.Minecraft.getInstance() : minecraft;
        Work.POOL.execute(() -> {
            List<Own.Found> l = List.of(); int[] total = {0}; String bad = ""; try { l = Own.search(q, from, STEP, total); } catch (Exception e) { System.err.println("[Space Client] mod search: " + e); bad = "offline"; }
            List<Own.Found> got = l; String b = bad; game.execute(() -> { if (mine != turn) return; loading = false; problem = b; offset = from + STEP; more = b.isEmpty() && offset < total[0]; for (var f : got) if (!found.contains(f)) found.add(f); fill(); });
        });
    }
    private List<Own.Item> mine() { String f = find.trim().toLowerCase(Locale.ROOT); List<Own.Item> l = new ArrayList<>(); for (Own.Item i : Own.items()) if (!i.ours() && i.name.toLowerCase(Locale.ROOT).contains(f)) l.add(i); return l; }
    private int count() { return adding ? found.size() : mine().size(); }
    private void flip(Own.Item i) { note = Own.set(i, !i.on); fill(); }
    private void add(Own.Found m) {
        String s = state(m.id()); if (s.equals("adding") || s.equals("added")) return; state.put(m.id(), "adding"); note = "";
        Own.add(m, t -> { state.put(m.id(), t.isEmpty() ? "added" : "failed"); note = t.isEmpty() ? "" : t; });
    }
    private void fill() {
        if (font == null || rows == 0) return; for (Btn b : shown) removeWidget(b); shown.clear(); int n = count(); row = Math.clamp(row, 0, Math.max(0, n - rows)); if (adding && n - row < rows * 2 && problem.isEmpty() && pause < 0) load(false); List<Own.Item> l = adding ? List.of() : mine();
        for (int k = row; k < Math.min(n, row + rows); k++) {
            int x = cx + cw - 72, y = top + (k - row) * ROW + 5;
            if (adding) { Own.Found m = found.get(k); shown.add(new Btn(x, y, 62, 16, m.name() + ": " + say("add"), (g, b, hot) -> { String s = state(m.id()); int c = s.startsWith("add") ? Draw.OFF : s.equals("failed") ? 0xFFB8433F : Draw.GREEN; key(g, b, hot && !s.startsWith("add"), c, say(s.isEmpty() ? "add" : s)); }, () -> add(m))); }
            else { Own.Item i = l.get(k); shown.add(new Btn(x, y, 62, 16, i.name + ": " + say(i.on ? "enabled" : "disabled"), (g, b, hot) -> key(g, b, hot, i.on ? Draw.GREEN : Draw.OFF, say(i.on ? "enabled" : "disabled")), () -> flip(i))); }
            addRenderableWidget(shown.getLast());
        }
    }
    private static void key(GuiGraphicsExtractor g, Btn b, boolean hot, int c, String t) { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 16, hot ? Draw.mix(c, 0xFFFFFFFF, .15f) : c); Draw.mid(g, Draw.fit(t, b.getWidth() - 4), b.getX() + b.getWidth() / 2, b.getY() + 4, Draw.WHITE); }
    @Override public void tick() { super.tick(); if (pause >= 0 && --pause < 0) { load(true); fill(); } }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        super.under(g, mx, my); Draw.text(g, say("mymods"), cx, py + 11, Draw.WHITE); int n = count(); List<Own.Item> l = adding ? List.of() : mine();
        if (adding) { String s = "modrinth.com"; g.text(font, s, cx + cw - 10 - font.width(s), py + 31, Draw.SOFT, false); }
        if (n == 0) { int y = top + 20; String t = adding ? say(loading || pause >= 0 ? "loading" : problem.isEmpty() ? "nothing" : "offline") : say(Own.scanned ? "nothing" : "loading"); for (var x : font.split(Component.literal(t), cw - 20)) { g.text(font, x, cx + 10, y, Draw.SOFT, false); y += 11; } }
        for (int k = row; k < Math.min(n, row + rows); k++) {
            int y = top + (k - row) * ROW, w = cw - 6, c = Draw.SOFT; String name, text;
            if (adding) { name = found.get(k).name(); text = found.get(k).text(); if (state(found.get(k).id()).equals("added")) { text = say("modlater"); c = 0xFFFFC95C; } }
            else { Own.Item i = l.get(k); name = i.name; boolean wait = i.on != i.running; text = wait ? say("modlater") : i.version; if (wait) c = 0xFFFFC95C; }
            Draw.round(g, cx, y, w, ROW - 2, mx >= cx && mx < cx + w && my >= y && my < y + ROW - 2 ? Draw.CARD_HOT : Draw.CARD); Draw.round(g, cx + 4, y + 4, 18, 18, TILES[Math.floorMod(name.hashCode(), TILES.length)]);
            Draw.mid(g, name.isEmpty() ? "?" : new String(Character.toChars(Character.toUpperCase(name.codePointAt(0)))), cx + 13, y + 9, Draw.WHITE); Draw.text(g, Draw.fit(name, w - 100), cx + 27, y + 4, Draw.WHITE); g.text(font, Draw.fit(text, w - 100), cx + 27, y + 15, c, false);
        }
        bar(g, px + pw - 6, top, rows * ROW - 2, row, rows, n);
        String t = !note.isEmpty() ? note : Own.waiting() > 0 ? say("modrestart") : say("modwhen"); int y = py + ph - 23, c = !note.isEmpty() ? 0xFFFF9A8A : Own.waiting() > 0 ? 0xFFFFC95C : Draw.SOFT, at = 0;
        for (var x : font.split(Component.literal(t), cw - 4)) { if (at++ == 2) break; g.text(font, x, cx, y, c, false); y += 10; }
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}
