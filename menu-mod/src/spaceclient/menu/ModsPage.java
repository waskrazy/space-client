package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.network.chat.Component;

/** The Space Mods menu: one list, a card for every mod, each above the next. */
public class ModsPage extends Page {
    private static final int CH = 26, GAP = 4, SW = 84;
    private static int tab, row; private static String find = "";
    private final List<Btn> cards = new ArrayList<>(); private EditBox search; private int x0, w, top, rows, total;
    public ModsPage(Screen back) { super(back, Component.literal("Space Mods")); }

    @Override protected void init() {
        w = Math.min(width - 24, 420); x0 = (width - w) / 2; top = 46; rows = Math.max(1, (height - top - 28 + GAP) / (CH + GAP)); cards.clear();
        search = new EditBox(font, x0 + w - 110, 7, 110, 16, Component.literal(say("search"))); search.setMaxLength(40); search.setValue(find); search.setHint(Component.literal(say("search")));
        search.setResponder(s -> { find = s; row = 0; fill(); }); addRenderableWidget(search);
        String[] tabs = {say("all"), say("on"), say("favorites")}; int tx = x0;
        for (int i = 0; i < 3; i++) {
            int n = i, tw = Draw.width(tabs[i]) + 14;
            addRenderableWidget(new Btn(tx, 27, tw, 15, tabs[i], (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 15, tab == n ? Draw.ACCENT : hot ? 0xF03A4576 : 0xFF1C2340); Draw.mid(g, b.label(), b.getX() + b.getWidth() / 2, b.getY() + 4, Draw.WHITE); }, () -> { tab = n; row = 0; fill(); }));
            tx += tw + 4;
        }
        int bw = (w - 2 * GAP) / 3, by = height - 23;
        addRenderableWidget(new Btn(x0, by, bw, 18, say("profile") + ": " + Conf.PROFILES[Conf.profile()], Btn::plain, () -> { Conf.profile((Conf.profile() + 1) % Conf.PROFILES.length); rebuildWidgets(); }));
        Btn move = new Btn(x0 + bw + GAP, by, bw, 18, say("move"), Btn::plain, () -> open(new MovePage(this))); move.active = minecraft.player != null; addRenderableWidget(move);
        addRenderableWidget(new Btn(x0 + 2 * (bw + GAP), by, bw, 18, say("done"), Btn::plain, this::onClose)); fill();
    }
    private List<Mod> shown() {
        String f = find.trim().toLowerCase(Locale.ROOT); List<Mod> l = new ArrayList<>();
        for (Mod m : Mods.ALL) if ((tab == 0 || tab == 1 && m.on() || tab == 2 && m.liked()) && m.name.toLowerCase(Locale.ROOT).contains(f)) l.add(m);
        return l;
    }
    private void fill() {
        for (Btn b : cards) removeWidget(b); cards.clear();
        List<Mod> l = shown(); total = l.size(); row = Math.clamp(row, 0, Math.max(0, total - rows)); int right = x0 + w - 5;
        for (int i = row; i < Math.min(l.size(), row + rows); i++) {
            Mod m = l.get(i); int y = top + (i - row) * (CH + GAP);
            card(new Btn(right - SW - 40, y + 7, 12, 12, m.name + ": " + say("favorite"), (g, b, hot) -> Draw.heart(g, b.getX() + 1, b.getY() + 3, m.liked() ? 0xFFFF5C7A : hot ? 0xFFAAB3D0 : 0xFF4A5478), () -> { m.like(!m.liked()); if (tab == 2) fill(); }));
            card(new Btn(right - SW - 22, y + 5, 18, 15, m.name + ": " + say("settings"), ModsPage::sliders, () -> open(new ModPage(this, m))));
            card(new Btn(right - SW, y + 5, SW, 15, m.name, Btn.toggle(m), () -> { m.on(!m.on()); if (m.id.equals("stopwatch") && !m.on()) Live.clearWatch(); if (tab == 1) fill(); }));
        }
    }
    private static void sliders(GuiGraphicsExtractor g, Btn b, boolean hot) {
        int x = b.getX(), y = b.getY(); Draw.round(g, x, y, 18, 15, hot ? 0xFF4A5688 : Draw.OFF);
        for (int k = 0; k < 3; k++) { g.fill(x + 4, y + 4 + k * 3, x + 14, y + 5 + k * 3, 0xFF7A84A8); int n = x + new int[]{6, 11, 8}[k]; g.fill(n, y + 3 + k * 3, n + 2, y + 6 + k * 3, Draw.WHITE); }
    }
    private void card(Btn b) { cards.add(b); addRenderableWidget(b); }

    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.round(g, x0 - 8, 2, w + 16, height - 4, Draw.PANEL); Draw.pic(g, "item/firework_rocket", x0, 7, 16, 16); Draw.text(g, "SPACE MODS", x0 + 20, 11, Draw.WHITE);
        List<Mod> l = shown(); if (l.isEmpty()) Draw.mid(g, say("nothing"), width / 2, top + 30, Draw.SOFT);
        for (int i = row; i < Math.min(l.size(), row + rows); i++) {
            Mod m = l.get(i); int y = top + (i - row) * (CH + GAP); boolean hot = mx >= x0 && mx < x0 + w && my >= y && my < y + CH;
            Draw.round(g, x0, y, w, CH, hot ? Draw.CARD_HOT : Draw.CARD); Draw.pic(g, m.icon, x0 + 6, y + 3, 20, 20); Draw.text(g, Draw.fit(m.name, w - SW - 84), x0 + 34, y + 9, Draw.WHITE);
        }
        if (total > rows) { int h = rows * (CH + GAP) - GAP, bar = Math.max(12, h * rows / total), y = top + (h - bar) * row / (total - rows); g.fill(x0 + w + 2, top, x0 + w + 4, top + h, 0xFF1C2340); g.fill(x0 + w + 2, y, x0 + w + 4, y + bar, Draw.ACCENT); }
    }
    private void scroll(int by) { int old = row; row = Math.clamp(row + by, 0, Math.max(0, total - rows)); if (row != old) fill(); }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) scroll(v > 0 ? -2 : 2); return true; }
    @Override public boolean keyPressed(KeyEvent e) {
        if (!search.isFocused() && e.key() > 0 && e.key() == Live.MENU_KEY.code()) { onClose(); return true; }
        if (e.key() == InputConstants.KEY_PAGEDOWN || e.key() == InputConstants.KEY_PAGEUP) { scroll(e.key() == InputConstants.KEY_PAGEDOWN ? rows : -rows); return true; }
        return super.keyPressed(e);
    }
}
