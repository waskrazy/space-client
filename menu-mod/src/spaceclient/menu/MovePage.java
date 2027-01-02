package spaceclient.menu;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;

/** Drag things around the game screen. The menu key opens it as the hub: the same, with the way to every menu in the middle. */
public class MovePage extends Page {
    private Mod drag; private double dx, dy; private final boolean hub;
    public MovePage(Screen back) { this(back, false); }
    public MovePage(Screen back, boolean hub) { super(back, Component.literal(hub ? "Space Client" : "Move things")); this.hub = hub; }
    @Override public void onClose() { open(back); }
    @Override protected void init() {
        if (hub) { middle(); return; }
        addRenderableWidget(new Btn(width / 2 - 50, height - 26, 100, 18, say("done"), Btn::plain, this::onClose));
    }
    private void middle() {
        int cx = width / 2, y = height / 2 - 8; addRenderableWidget(new Btn(cx - 66, y, 132, 24, "MODS", (g, b, hot) -> { Draw.round(g, b.getX() - 1, b.getY() - 1, 134, 26, hot ? Draw.WHITE : 0x60FFFFFF); Draw.glow(g, b.getX(), b.getY(), 132, 24, hot ? Draw.hot() : Draw.ACCENT, Draw.mix(Draw.ACCENT, 0xFF101530, hot ? .2f : .4f)); Draw.pic(g, Draw.ROCKET, cx - 30, b.getY() + 5, 14, 14); Draw.text(g, "MODS", cx - 8, b.getY() + 8, Draw.WHITE); }, () -> open(new ModsPage(null))));
        List<Object[]> l = new ArrayList<>(); l.add(new Object[]{say("mymods"), "item/bundle", (Runnable) () -> open(new MyModsPage(null))}); l.add(new Object[]{say("looks"), "item/leather_chestplate", (Runnable) () -> open(new LooksPage(null))}); l.add(new Object[]{"FPS", "block/redstone_torch", (Runnable) () -> open(new FpsPage(null))}); l.add(new Object[]{"Waypoints", "item/ender_eye", (Runnable) () -> open(new Ways(this))});
        if (minecraft.getSingleplayerServer() != null) l.add(new Object[]{say("friends"), "item/cake", (Runnable) () -> open(new OnlinePage(this))});
        int x = cx - (l.size() * 26 - 4) / 2; for (Object[] o : l) { String p = (String) o[1]; Btn b = new Btn(x, y + 31, 22, 22, (String) o[0], (g, k, hot) -> { Draw.round(g, k.getX(), k.getY(), 22, 22, hot ? Draw.hot() : 0xFF55608F); Draw.round(g, k.getX() + 1, k.getY() + 1, 20, 20, hot ? 0xFF2B3568 : 0xF0141931); Draw.pic(g, p, k.getX() + 3, k.getY() + 3, 16, 16); }, (Runnable) o[2]); b.setTooltip(net.minecraft.client.gui.components.Tooltip.create(Component.literal((String) o[0]))); addRenderableWidget(b); x += 26; }
    }
    @Override public boolean keyPressed(net.minecraft.client.input.KeyEvent e) { if (hub && e.key() > 0 && e.key() == Live.MENU_KEY.code()) { onClose(); return true; } return super.keyPressed(e); }
    /** Scrolling over something makes it bigger or smaller. */
    @Override public boolean mouseScrolled(double x, double y, double h, double v) {
        List<Mods.Placed> l = Mods.layout(width, height, true); Collections.reverse(l); for (Mods.Placed p : l) if (v != 0 && in(p, x, y)) { for (Opt o : p.m().opts) if (o.label().equals("Size")) o.set().accept(Math.clamp(o.get().getAsInt() + (v > 0 ? 1 : -1), 0, o.values().length - 1)); return true; }
        return super.mouseScrolled(x, y, h, v);
    }
    @Override public void extractBackground(GuiGraphicsExtractor g/*P*/) { g.fill(0, 0, width, height, 0x50000000); }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        List<Mods.Placed> l = Mods.layout(width, height, true); Draw.mid(g, Draw.fit(say(l.isEmpty() ? "nohud" : "hubhint"), width - 10), width / 2, hub ? height / 2 + 52 : height - 40, Draw.WHITE);
        for (Mods.Placed p : l) { boolean hot = p.m() == drag || drag == null && in(p, mx, my); Mods.draw(g, p); g.outline(p.x() - 1, p.y() - 1, p.w() + 2, p.h() + 2, hot ? 0xFFFFFFFF : Draw.ACCENT); }
        if (hub) { int w = Math.min(190, width / 2), h = w / 6; Draw.pic(g, "space-client-menu:textures/gui/logo.png", (width - w) / 2, height / 2 - 20 - h, w, h); }
    }
    private static boolean in(Mods.Placed p, double x, double y) { return x >= p.x() && x < p.x() + p.w() && y >= p.y() && y < p.y() + p.h(); }
    @Override public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        if (super.mouseClicked(e, twice)) return true;
        List<Mods.Placed> l = Mods.layout(width, height, true); Collections.reverse(l);
        for (Mods.Placed p : l) if (in(p, e.x(), e.y())) { if (e.button() == com.mojang.blaze3d.platform.InputConstants.MOUSE_BUTTON_RIGHT) { open(new ModPage(this, p.m())); return true; } drag = p.m(); dx = e.x() - p.x(); dy = e.y() - p.y(); return true; }
        return false;
    }
    @Override public boolean mouseDragged(MouseButtonEvent e, double x, double y) {
        if (drag == null) return super.mouseDragged(e, x, y);
        for (Mods.Placed p : Mods.layout(width, height, true)) if (p.m() == drag) Conf.set(drag.id + ".at", part(e.x() - dx, width - p.w()) + "," + part(e.y() - dy, height - p.h()));
        return true;
    }
    private static long part(double v, int room) { return room <= 0 ? 0 : Math.round(Math.clamp(v / room, 0.0, 1.0) * 10000); }
    @Override public boolean mouseReleased(MouseButtonEvent e) { drag = null; return super.mouseReleased(e); }
}
