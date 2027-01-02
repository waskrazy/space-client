package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.network.chat.Component;

/** The Space Mods menu: a card for every mod, with a look at what it does. Click a card to turn it on or off. */
public class ModsPage extends Menu {
    private static final int GAP = 5, CH = 60;
    private static final Set<String> VISUAL = Set.of("armorbar", "bossbar", "brightness", "camera", "crosshair", "chat", "fog", "dark", "fov", "hitbox", "hit", "scoreboard", "tablist", "title", "icon", "weather", "daytime", "toasts", "tooltips", "uiscale", "viewmodel", "titles", "beams", "nametags", "nick", "itemphysics", "light", "joining", "pausemenu", "startup", "lowfire", "looks", "attackindicator", "autohide", "shulker", "tnt", "despawn");
    /** What a card shows for things that are only words on the screen. */
    static final Map<String, String> SAMPLE = Map.ofEntries(Map.entry("fps", "144 FPS"), Map.entry("cps", "8 | 3 CPS"), Map.entry("coordinates", "XYZ 128 / 64 / -32"), Map.entry("ping", "32 ms"), Map.entry("time", "12:45"), Map.entry("potions", "Speed II 1:30"), Map.entry("direction", "North 180\u00b0"), Map.entry("combo", "5 hits"), Map.entry("reach", "2.98 blocks"), Map.entry("speed", "5.61 blocks/s"), Map.entry("tps", "20.0 TPS"), Map.entry("playtime", "Played 1:24:09"), Map.entry("system", "Memory 42%"), Map.entry("saturation", "Saturation 12.8"), Map.entry("server", "play.example.net"), Map.entry("stopwatch", "0:42"), Map.entry("hearts", "18 / 20 HP"), Map.entry("itemcounter", "64 x Oak Log"), Map.entry("sprint", "Sprint: on"), Map.entry("day", "Day 27"), Map.entry("blocks", "192 blocks"), Map.entry("active", "12 mods on"), Map.entry("damage", "Cow 6 / 10"), Map.entry("lowitem", "Sword: 40 left"), Map.entry("blockindicator", "Grass Block"));
    private static int tab, row; private static String find = "";
    private final List<Btn> cards = new ArrayList<>(); private EditBox search; private int top, rows, cols, cardW, total;
    public ModsPage(Screen back) { super(back, "Space Mods"); }
    @Override protected String here() { return "mods"; }

    @Override protected void init() {
        frame(); cards.clear(); cols = cw >= 390 ? 4 : cw >= 300 ? 3 : 2; cardW = (cw - 4 - (cols - 1) * GAP) / cols; top = py + 30; rows = Math.max(1, (ph - 30 - 26 + GAP) / (CH + GAP));
        int sw = Math.min(130, cw / 3); search = new EditBox(font, cx + 66, py + 6, sw, 16, Component.literal(say("search"))); search.setMaxLength(40); search.setValue(find); search.setHint(Component.literal(say("search")));
        search.setResponder(s -> { find = s; row = 0; fill(); }); addRenderableWidget(search);
        String[] t = {say("all"), say("on"), "HUD", say("visual"), say("gameplay"), say("favorites")}; int x = cx, y = py + ph - 21, pr = Math.min(96, cw / 4), room = cw - pr - 4, full = 0; for (String s : t) full += Draw.width(s) + 12; boolean tight = full + 15 > room;
        for (int i = 0; i < t.length; i++) { int n = i, w = tight ? (room - 15) / 6 : Draw.width(t[i]) + 12; tab(x, y, w, t[i], tab == i, () -> { tab = n; row = 0; rebuildWidgets(); }); x += w + 3; }
        addRenderableWidget(new Btn(cx + cw - pr, y, pr, 15, say("profile") + ": " + Conf.PROFILES[Conf.profile()], Btn::plain, () -> { Conf.profile((Conf.profile() + 1) % Conf.PROFILES.length); rebuildWidgets(); })); fill();
    }
    private static boolean in(Mod m) { return switch (tab) { case 1 -> m.on(); case 2 -> m.hud != null; case 3 -> VISUAL.contains(m.id); case 4 -> m.hud == null && !VISUAL.contains(m.id); case 5 -> m.liked(); default -> true; }; }
    private List<Mod> shown() { String f = find.trim().toLowerCase(Locale.ROOT); List<Mod> l = new ArrayList<>(); for (Mod m : Mods.ALL) if (in(m) && m.name.toLowerCase(Locale.ROOT).contains(f)) l.add(m); return l; }
    private void fill() {
        for (Btn b : cards) removeWidget(b); cards.clear(); List<Mod> l = shown(); total = (l.size() + cols - 1) / cols; row = Math.clamp(row, 0, Math.max(0, total - rows));
        for (int i = row * cols; i < Math.min(l.size(), (row + rows) * cols); i++) {
            Mod m = l.get(i); int x = cx + i % cols * (cardW + GAP), y = top + (i / cols - row) * (CH + GAP);
            card(new Btn(x + 5, y + CH - 18, 16, 13, m.name + ": " + say("settings"), ModsPage::sliders, () -> open(new ModPage(this, m))));
            card(new Btn(x + cardW - 14, y + 4, 11, 10, m.name + ": " + say("favorite"), (g, b, hot) -> Draw.heart(g, b.getX() + 1, b.getY() + 1, m.liked() ? 0xFFFF5C7A : hot ? 0xFFAAB3D0 : 0xFF4A5478), () -> { m.like(!m.liked()); if (tab == 5) fill(); }));
            card(new Btn(x, y, cardW, CH, m.name, (g, b, hot) -> { }, () -> { m.on(!m.on()); if (m.id.equals("stopwatch") && !m.on()) Live.clearWatch(); if (tab == 1) fill(); }));
        }
    }
    private static void sliders(GuiGraphicsExtractor g, Btn b, boolean hot) {
        int x = b.getX(), y = b.getY(); Draw.round(g, x, y, 16, 13, hot ? 0xFF4A5688 : Draw.OFF); x++;
        for (int k = 0; k < 3; k++) { g.fill(x + 2, y + 3 + k * 3, x + 12, y + 4 + k * 3, 0xFF7A84A8); int n = x + new int[]{4, 8, 6}[k]; g.fill(n, y + 2 + k * 3, n + 2, y + 5 + k * 3, Draw.WHITE); }
    }
    private void card(Btn b) { cards.add(b); addRenderableWidget(b); }

    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        super.under(g, mx, my); Draw.text(g, "Mods", cx, py + 11, Draw.WHITE); String n = Mods.ALL.stream().filter(Mod::on).count() + "/" + Mods.ALL.size(); Draw.text(g, n, cx + 27, py + 11, Draw.SOFT);
        List<Mod> l = shown(); if (l.isEmpty()) Draw.mid(g, say("nothing"), cx + cw / 2, top + 40, Draw.SOFT);
        for (int i = row * cols; i < Math.min(l.size(), (row + rows) * cols); i++) {
            Mod m = l.get(i); int x = cx + i % cols * (cardW + GAP), y = top + (i / cols - row) * (CH + GAP); boolean on = m.on(), hot = mx >= x && mx < x + cardW && my >= y && my < y + CH;
            Draw.round(g, x, y, cardW, CH, on ? hot ? Draw.hot() : Draw.mix(Draw.ACCENT, 0xFF141931, .35f) : hot ? 0xFF55608F : 0xFF262D4E); Draw.round(g, x + 1, y + 1, cardW - 2, CH - 2, on ? Draw.mix(0xFF141931, Draw.ACCENT, hot ? .3f : .2f) : hot ? 0xFF1E2444 : 0xFF141931); Draw.text(g, Draw.fit(m.name, cardW - 24), x + 6, y + 6, on ? Draw.WHITE : Draw.SOFT); int bw = cardW - 30, c = on ? Draw.GREEN : 0xFF2A3152; Draw.round(g, x + 25, y + CH - 18, bw, 13, hot ? Draw.mix(c, 0xFFFFFFFF, .15f) : c); Draw.mid(g, Draw.fit(say(on ? "enabled" : "disabled"), bw - 4), x + 25 + bw / 2, y + CH - 15, on ? Draw.WHITE : Draw.SOFT); show(g, m, x, y);
        }
        bar(g, px + pw - 6, top, rows * (CH + GAP) - GAP, row, rows, total);
    }
    /** What it looks like in the game, or its picture. */
    private void show(GuiGraphicsExtractor g, Mod m, int x, int y) {
        int mid = x + cardW / 2, my = y + 29; String s = SAMPLE.get(m.id);
        if (s != null) { int w = Draw.width(s) + 8; float k = Math.min(1, (cardW - 12f) / w); if (k > .55f) { g.pose().pushMatrix(); g.pose().translate(mid - w * k / 2, my - 7 * k); g.pose().scale(k, k); Draw.round(g, 0, 0, w, 14, 0x90000000); Draw.text(g, s, 4, 3, m.opt("Color") > 0 ? m.color() : Draw.WHITE); g.pose().popMatrix(); return; } }
        if (m.id.equals("keystrokes")) { String[] k = {"W", "A", "S", "D"}; int[][] at = {{-6, -13}, {-19, 0}, {-6, 0}, {7, 0}}; for (int i = 0; i < 4; i++) { Draw.round(g, mid + at[i][0], my + at[i][1], 12, 12, i == 0 ? 0xD0FFFFFF : 0x90000000); g.text(font, k[i], mid + at[i][0] + 3, my + at[i][1] + 2, i == 0 ? 0xFF101528 : -1, false); } return; }
        if (m.id.equals("armorstatus")) { String[] p = {"item/diamond_helmet", "item/diamond_chestplate", "item/diamond_leggings", "item/diamond_boots"}; for (int i = 0; i < 4; i++) Draw.pic(g, p[i], mid - 26 + i * 13, my - 6, 13, 13); return; }
        if (m.id.equals("crosshair")) { g.fill(mid - 6, my, mid + 7, my + 1, m.color()); g.fill(mid, my - 6, mid + 1, my + 7, m.color()); return; }
        Draw.pic(g, m.icon, mid - 11, my - 11, 22, 22);
    }
    private void scroll(int by) { int old = row; row = Math.clamp(row + by, 0, Math.max(0, total - rows)); if (row != old) fill(); }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) scroll(v > 0 ? -1 : 1); return true; }
    @Override public boolean keyPressed(KeyEvent e) {
        if (!search.isFocused() && e.key() > 0 && e.key() == Live.MENU_KEY.code()) { onClose(); return true; }
        if (e.key() == InputConstants.KEY_PAGEDOWN || e.key() == InputConstants.KEY_PAGEUP) { scroll(e.key() == InputConstants.KEY_PAGEDOWN ? rows : -rows); return true; }
        return super.keyPressed(e);
    }
}