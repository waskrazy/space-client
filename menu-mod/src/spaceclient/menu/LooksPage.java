package spaceclient.menu;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;

/** The shop and wardrobe. Click a look to try it on; the button under it buys it, or puts it on or off. */
public class LooksPage extends Menu {
    private static final int GAP = 5, CH = 72; private static int tab, row; private static final String[] TABS = {"all", "hat", "face", "back", "aura", "pet", "emote"};
    private final List<Btn> cards = new ArrayList<>(); private int top, rows, cols, cardW, gw, total;
    public LooksPage(Screen back) { super(back, "Looks"); }
    @Override protected String here() { return "looks"; }
    @Override public void removed() { Looks.trying = null; super.removed(); }
    @Override protected void init() {
        frame(); cards.clear(); int side = cw >= 330 ? 118 : 0; gw = cw - side; cols = Math.max(2, Math.min(4, gw / 82)); cardW = (gw - 6 - (cols - 1) * GAP) / cols; top = py + 48; rows = Math.max(1, (ph - 48 - 18 + GAP) / (CH + GAP));
        String[] t = {say("all"), say("hats"), say("face"), say("back"), say("auras"), say("pets"), say("emotes")}; int full = 0, x = cx; for (String s : t) full += Draw.width(s) + 13; boolean tight = full > cw;
        for (int i = 0; i < t.length; i++) { int n = i, w = tight ? (cw - 18) / 7 : Draw.width(t[i]) + 10; tab(x, py + 28, w, t[i], tab == i, () -> { tab = n; row = 0; rebuildWidgets(); }); x += w + 3; }
        if (side > 0) { Me me = new Me(cx + cw - side / 2 + 4, py + ph - 34, Math.min(150, ph - 130), null); me.calm = true; addRenderableWidget(me); } fill();
    }
    private static List<Looks.Look> shown() { if (tab == 6) return Looks.EMOTES; List<Looks.Look> l = new ArrayList<>(); for (Looks.Look x : Looks.ALL) if (tab == 0 || x.kind().equals(TABS[tab])) l.add(x); return l; }
    private void fill() {
        for (Btn b : cards) removeWidget(b); cards.clear(); List<Looks.Look> l = shown(); total = (l.size() + cols - 1) / cols; row = Math.clamp(row, 0, Math.max(0, total - rows));
        for (int i = row * cols; i < Math.min(l.size(), (row + rows) * cols); i++) {
            Looks.Look k = l.get(i); int x = cx + i % cols * (cardW + GAP), y = top + (i / cols - row) * (CH + GAP); boolean emote = k.kind().equals("emote"), own = Purse.owns(k.id()), worn = own && !emote && Purse.wears(k.kind()).equals(k.id());
            String word = !own ? String.valueOf(k.price()) : emote ? say("owned") : say(worn ? "takeoff" : "wear");
            Btn b = new Btn(x + 4, y + CH - 18, cardW - 8, 14, k.name() + ": " + (own ? word : say("buy")), (g, q, hot) -> { int c = !q.active ? 0xFF2A3152 : own ? worn ? Draw.OFF : Draw.GREEN : Draw.ACCENT; Draw.round(g, q.getX(), q.getY(), q.getWidth(), 14, hot ? Draw.mix(c, -1, .15f) | 0xFF000000 : c); int w = Draw.width(word), tx = q.getX() + (q.getWidth() - w) / 2 + (own ? 0 : 6); if (!own) orb(g, tx - 12, q.getY() + 3); Draw.text(g, Draw.fit(word, cardW - 12), tx, q.getY() + 3, q.active || own ? Draw.WHITE : Draw.SOFT); }, () -> {
                if (!own) { if (Purse.buy(k.id(), k.price()) && !emote) Purse.wear(k.kind(), k.id()); } else if (!emote) Purse.wear(k.kind(), worn ? "" : k.id()); Looks.trying = null; fill(); });
            b.active = Purse.ready() && (own ? !emote : Purse.orbs() >= k.price()); add(b);
            if (!emote) add(new Btn(x, y, cardW, CH - 20, k.name(), (g, q, hot) -> { }, () -> Looks.trying = Looks.trying == k ? null : k));
        }
    }
    private void add(Btn b) { cards.add(b); addRenderableWidget(b); }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        super.under(g, mx, my); Draw.text(g, say("looks"), cx, py + 11, Draw.WHITE); List<Looks.Look> l = shown();
        for (int i = row * cols; i < Math.min(l.size(), (row + rows) * cols); i++) {
            Looks.Look k = l.get(i); int x = cx + i % cols * (cardW + GAP), y = top + (i / cols - row) * (CH + GAP); boolean hot = mx >= x && mx < x + cardW && my >= y && my < y + CH;
            if (Looks.trying == k) Draw.round(g, x - 1, y - 1, cardW + 2, CH + 2, 0xFFB9A6FF); Draw.round(g, x, y, cardW, CH, hot ? 0xFF262F55 : 0xFF1C2340); Draw.pic(g, "space-client-menu:textures/looks/" + k.id() + ".png", x + cardW / 2 - 18, y + 3, 36, 36); Draw.mid(g, Draw.fit(k.name(), cardW - 6), x + cardW / 2, y + 42, Draw.WHITE);
        }
        bar(g, cx + gw - 3, top, rows * (CH + GAP) - GAP, row, rows, total); String note = say(!Purse.ready() ? "nopurse" : tab == 6 ? "emotenote" : "onlyyou"); Draw.text(g, Draw.fit(note, cw), cx, py + ph - 14, Draw.SOFT);
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { int old = row; if (v != 0) row = Math.clamp(row + (v > 0 ? -1 : 1), 0, Math.max(0, total - rows)); if (row != old) fill(); return true; }
}