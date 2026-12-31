package spaceclient.menu;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;

/** Drag things around the game screen. */
public class MovePage extends Page {
    private Mod drag; private double dx, dy;
    public MovePage(Screen back) { super(back, Component.literal("Move things")); }
    @Override public void onClose() { open(back); }
    @Override protected void init() { addRenderableWidget(new Btn(width / 2 - 50, height - 26, 100, 18, say("done"), Btn::plain, this::onClose)); }
    @Override public void extractBackground(GuiGraphicsExtractor g/*P*/) { g.fill(0, 0, width, height, 0x50000000); }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        List<Mods.Placed> l = Mods.layout(width, height, true); Draw.mid(g, say(l.isEmpty() ? "nohud" : "drag"), width / 2, height - 40, Draw.WHITE);
        for (Mods.Placed p : l) { boolean hot = p.m() == drag || drag == null && in(p, mx, my); Mods.draw(g, p); g.outline(p.x() - 1, p.y() - 1, p.w() + 2, p.h() + 2, hot ? 0xFFFFFFFF : Draw.ACCENT); }
    }
    private static boolean in(Mods.Placed p, double x, double y) { return x >= p.x() && x < p.x() + p.w() && y >= p.y() && y < p.y() + p.h(); }
    @Override public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
        if (super.mouseClicked(e, twice)) return true;
        List<Mods.Placed> l = Mods.layout(width, height, true); Collections.reverse(l);
        for (Mods.Placed p : l) if (in(p, e.x(), e.y())) { drag = p.m(); dx = e.x() - p.x(); dy = e.y() - p.y(); return true; }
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
