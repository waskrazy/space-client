package spaceclient.menu;

import java.util.regex.*;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.util.HttpUtil;

/** Opens your own world to friends. The game shares it, and the e4mc mod gives it an address that works over the internet. */
public class OnlinePage extends Page {
    private static final Pattern ADDRESS = Pattern.compile("[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.e4mc\\.link", Pattern.CASE_INSENSITIVE);
    private static String address = ""; private static MinecraftServer from; private static long asked;
    private int copied; private String shape = "";
    public OnlinePage(Screen back) { super(back, Component.literal(say("friends"))); }
    public static boolean ready() { return FabricLoader.getInstance().isModLoaded("e4mc"); }
    /** e4mc says the address in the chat. */
    public static void hear(Component t) { var s = Minecraft.getInstance().getSingleplayerServer(); if (s == null) return; Matcher m = ADDRESS.matcher(t.getString()); if (m.find()) { address = m.group(); from = s; } }
    public static String address() { var s = Minecraft.getInstance().getSingleplayerServer(); return s != null && s == from && s.isPublished() ? address : ""; }
    private void start() { var s = minecraft.getSingleplayerServer(); if (s == null || s.isPublished()) return; address = ""; asked = System.currentTimeMillis(); s.publishServer(MinecraftServer.MultiplayerScope.LAN, false, HttpUtil.getAvailablePort()); rebuildWidgets(); }
    /** e4mc keeps its address open until the owner of the world tells it to stop. */
    private void stop() { var s = minecraft.getSingleplayerServer(); if (s != null) { var me = s.getPlayerList().getPlayer(minecraft.player.getUUID()); if (me != null) s.execute(() -> s.getCommands().performPrefixedCommand(me.createCommandSourceStack().withSuppressedOutput(), "e4mc stop")); s.unpublishServer(); } address = ""; rebuildWidgets(); }
    private String now() { var s = minecraft.getSingleplayerServer(); return s == null ? "none" : !ready() ? "mod" : !s.isPublished() ? "off" : address().isEmpty() ? "wait" : "on"; }
    @Override public void tick() { super.tick(); if (copied > 0) copied--; if (!shape.equals(now())) rebuildWidgets(); }
    @Override protected void init() {
        shape = now(); int x = width / 2 - 100, y = height / 2 + 22;
        if (shape.equals("off")) addRenderableWidget(new Btn(x, y, 200, 24, say("goonline"), (g, b, hot) -> { Draw.round(g, x, y, 200, 24, hot ? Draw.mix(Draw.GREEN, 0xFFFFFFFF, .15f) : Draw.GREEN); Draw.mid(g, b.label(), x + 100, y + 8, Draw.WHITE); }, this::start));
        if (shape.equals("on")) addRenderableWidget(new Btn(x, y, 98, 24, say("copyaddress"), (g, b, hot) -> { Draw.round(g, x, y, 98, 24, hot ? 0xFF937AFF : Draw.ACCENT); Draw.mid(g, Draw.fit(copied > 0 ? say("copied") : b.label(), 94), x + 49, y + 8, Draw.WHITE); }, () -> { minecraft.keyboardHandler.setClipboard(address()); copied = 40; }));
        if (shape.equals("on") || shape.equals("wait")) { int l = shape.equals("on") ? x + 102 : x, n = shape.equals("on") ? 98 : 200; addRenderableWidget(new Btn(l, y, n, 24, say("gooffline"), Btn::plain, this::stop)); }
        addRenderableWidget(new Btn(x, y + 30, 200, 20, say("done"), Btn::plain, this::onClose));
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        int w = Math.min(width - 16, 300), x = (width - w) / 2, top = height / 2 - 76; Draw.round(g, x, top, w, 156, Draw.PANEL); Draw.mid(g, say("friends"), width / 2, top + 10, Draw.WHITE);
        String t = switch (shape) { case "none" -> say("openworld"); case "mod" -> say("needonline"); case "off" -> say("whojoins"); case "wait" -> say(System.currentTimeMillis() - asked > 30000 ? "noaddress" : "getaddress"); default -> say("sendaddress"); }; int y = top + 28;
        if (shape.equals("on")) { Draw.round(g, x + 12, y, w - 24, 18, 0xFF1C2340); Draw.mid(g, Draw.fit(address(), w - 32), width / 2, y + 5, 0xFF8ED622); y += 24; }
        for (var l : font.split(Component.literal(t), w - 24)) { g.text(font, l, x + 12, y, Draw.SOFT, false); y += 10; }
        var s = minecraft.getSingleplayerServer(); if (shape.equals("on") && s != null) Draw.mid(g, s.getPlayerList().getPlayerCount() + " / " + s.getMaxPlayers(), width / 2, height / 2 + 10, Draw.WHITE);
    }
}