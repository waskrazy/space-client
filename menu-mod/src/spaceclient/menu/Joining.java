package spaceclient.menu;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;

/** The loading screen while you join a server: its logo, name and address, what is happening, and a bar. */
public final class Joining {
    private static final int W = 230, H = 172; private static float bar; private static Recent.Item item; private static ServerData of;
    private Joining() { }
    public static boolean on() { return Mods.on("joining") && Live.server != null && Minecraft.getInstance().getSingleplayerServer() == null; }
    private static int x(Screen s) { return (s.width - W) / 2; }
    private static int y(Screen s) { return Math.max(4, (s.height - H) / 2); }
    public static void start() { bar = 0; }
    /** Put the game's own Cancel button at the bottom of the card. */
    public static void place(Screen s) { for (var c : s.children()) if (c instanceof AbstractWidget a) { a.setX(x(s) + 16); a.setY(y(s) + H - 32); a.setWidth(W - 32); } }
    /** The steps come in this order, so the bar only moves forward. */
    public static float stepOf(Component c) {
        if (c == null) return .1f; String k = c.getContents() instanceof TranslatableContents t ? t.getKey() : ""; return switch (k) { case "connect.connecting" -> .2f; case "connect.authorizing", "connect.negotiating" -> .35f; case "connect.encrypting" -> .45f; case "connect.transferring" -> .55f; case "connect.joining" -> .65f; default -> .3f; };
    }
    public static void draw(GuiGraphicsExtractor g, Screen s, Component what, float to) {
        ServerData d = Live.server; if (d != of) { of = d; item = Recent.of(d); if (item == null) item = new Recent.Item(d, 0); if (item.pic == null && item.made == null) item.made = Pics.read(d.getIconBytes()); }
        if (!Pics.draw(g, s.width, s.height)) g.fillGradient(0, 0, s.width, s.height, 0xFF0B0E22, 0xFF2A2766); g.fill(0, 0, s.width, s.height, 0x50080A18);
        int x = x(s), y = y(s), mid = s.width / 2; Draw.round(g, x, y, W, H, 0x70B9C4F0); Draw.round(g, x + 1, y + 1, W - 2, H - 2, 0xE0141A30); Draw.round(g, mid - 21, y + 13, 42, 42, 0x50B9C4F0); Home.logo(g, item, mid - 19, y + 15, 38);
        g.pose().pushMatrix(); String n = Draw.fit(d.name, 140); g.pose().translate(mid - Draw.width(n) * .7f, y + 63); g.pose().scale(1.4f, 1.4f); Draw.text(g, n, 0, 0, Draw.WHITE); g.pose().popMatrix();
        if (Mods.get("joining").opt("Address") == 0) Draw.mid(g, Draw.fit(d.ip, W - 20), mid, y + 80, Draw.SOFT); Draw.mid(g, Draw.fit(what.getString(), W - 20), mid, y + 99, 0xFFD8DDF2);
        bar += (Math.max(bar, to) - bar) * .06f; int bx = x + 16, bw = W - 32, full = Math.round(bw * Math.clamp(bar, 0, 1)), by = y + 116; g.fill(bx, by, bx + bw, by + 2, 0xFF2A3158); g.fill(bx, by, bx + full, by + 2, 0xFF2F55FF);
        int p = (int) (System.currentTimeMillis() / 6 % (bw + 40)) - 40; g.fill(bx + Math.clamp(p, 0, bw), by, bx + Math.clamp(p + 40, 0, bw), by + 2, 0x70A9BAFF); // the light shows it is still working
    }
}
