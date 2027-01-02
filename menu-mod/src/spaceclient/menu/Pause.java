package spaceclient.menu;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Consumer;
import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.ItemContainerContents;

/** Small additions to the game's own screens. */
public final class Pause {
    private Pause() { }
    public static Btn button(Screen s) { return new Btn(8, 8, 108, 20, "SPACE MODS", Btn.glowing("item/firework_rocket"), () -> Page.open(new ModsPage(s))); }
    private static final int WIDE = 178;
    /** At the side, or in the middle when Essential needs both sides. */
    private static int left(Screen s) { return Anchor.ESSENTIAL ? (s.width - WIDE) / 2 : 6; }
    /** The game's own buttons, all of them, in a panel at the side. Buttons other mods added come along. */
    public static void fill(Screen s, List<? extends net.minecraft.client.gui.components.events.GuiEventListener> old, Consumer<net.minecraft.client.gui.components.AbstractWidget> add) {
        List<net.minecraft.client.gui.components.AbstractButton> all = new ArrayList<>(); for (var o : old) if (o instanceof net.minecraft.client.gui.components.AbstractButton b && !(o instanceof Btn) && !b.getClass().getName().startsWith("gg.essential.") && !b.getMessage().getString().isBlank()) all.add(b);
        String go = word("menu.returnToGame"), out = word("menu.disconnect"), save = word("menu.returnToMenu"), opt = word("menu.options").replace("...", ""); int x = left(s) + 8, w = WIDE - 16, y = 50, half = (w - 4) / 2;
        var first = all.stream().filter(b -> b.getMessage().getString().equals(go)).findFirst(); var last = all.stream().filter(b -> b.getMessage().getString().equals(out) || b.getMessage().getString().equals(save)).findFirst(); first.ifPresent(all::remove); last.ifPresent(all::remove);
        add.accept(new Btn(x, y, w, 26, go, (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 26, hot ? Draw.hot() : Draw.ACCENT); Draw.mid(g, b.label(), b.getX() + b.getWidth() / 2, b.getY() + 9, Draw.WHITE); }, () -> { if (first.isPresent()) push(first.get()); else s.onClose(); })); y += 34;
        add.accept(new Btn(x, y, half, 20, "SPACE MODS", Btn::plain, () -> Page.open(new ModsPage(s)))); add.accept(new Btn(x + half + 4, y, half, 20, Page.say("looks"), Btn::plain, () -> Page.open(new LooksPage(s)))); y += 24; if (Minecraft.getInstance().getSingleplayerServer() != null) { add.accept(new Btn(x, y, w, 20, Page.say("friends"), Btn::plain, () -> Page.open(new OnlinePage(s)))); y += 24; } y += 4;
        int rows = (all.size() + 1) / 2, step = Math.clamp((s.height - y - 38) / Math.max(1, rows), 13, 22), i = 0;
        for (var b : all) { String t = b.getMessage().getString().replace("...", "").replace("\u2026", ""); boolean whole = i == all.size() - 1 && i % 2 == 0; Btn n = new Btn(x + i % 2 * (half + 4), y + i / 2 * step, whole ? w : half, step - 3, t, Btn::plain, () -> push(b)); n.active = b.active; if (Draw.width(t) > n.getWidth() - 6) n.setTooltip(net.minecraft.client.gui.components.Tooltip.create(b.getMessage())); add.accept(n); i++; }
        last.ifPresent(b -> { Btn n = new Btn(x, s.height - 32, w, 20, b.getMessage().getString(), (g, k, hot) -> { Draw.round(g, k.getX(), k.getY(), k.getWidth(), 20, hot ? 0xFFE5484D : 0xFF7A2A38); Draw.mid(g, Draw.fit(k.label(), w - 6), k.getX() + w / 2, k.getY() + 6, Draw.WHITE); }, () -> push(b)); n.active = b.active; add.accept(n); });
        Anchor.pause(s, add, Minecraft.getInstance().getSingleplayerServer() != null);
    }
    private static String word(String k) { return Component.translatable(k).getString(); }
    private static void push(net.minecraft.client.gui.components.AbstractButton b) { b.onPress(new net.minecraft.client.input.MouseButtonInfo(com.mojang.blaze3d.platform.InputConstants.MOUSE_BUTTON_LEFT, 0)); }
    /** The panel, with where you are playing at the top. */
    public static void panel(GuiGraphicsExtractor g, Screen s) {
        Minecraft mc = Minecraft.getInstance(); int x = left(s); Draw.panel(g, x, 6, WIDE, s.height - 12); var d = mc.getCurrentServer(); String name, line;
        if (d != null && mc.getSingleplayerServer() == null) { Recent.Item i = Recent.now(d); String p = i.logo(); Draw.pic(g, p == null ? "misc/unknown_server" : p, x + 8, 14, 26, 26); name = d.name.isBlank() || d.name.equals(word("selectServer.defaultName")) ? d.ip : d.name; var c = mc.getConnection(); var me = c == null || mc.player == null ? null : c.getPlayerInfo(mc.player.getUUID()); line = (c == null ? "" : c.getOnlinePlayers().size() + " " + Page.say("online")) + (me == null ? "" : "  " + me.getLatency() + " ms"); }
        else { Draw.pic(g, "block/grass_block_side", x + 8, 14, 26, 26); var m = mc.getSingleplayerServer(); name = m == null ? word("menu.game") : m.getWorldData().getLevelName(); line = word("menu.singleplayer"); }
        if (Mods.on("logo")) { float k = Draw.markSize(s.width, false); Draw.mark(g, s.width - Math.round(Draw.markWidth() * k) - 8, s.height - Math.round(14 * k) - 8, k); } Draw.text(g, Draw.fit(name, WIDE - 48), x + 40, 17, Draw.WHITE); line += (line.isEmpty() ? "" : "  ") + Time.now(); Draw.text(g, Draw.fit(line, WIDE - 48), x + 40, 29, Draw.SOFT);
    }
    public static boolean canReconnect() { return Live.server != null && Live.address != null && Mods.on("reconnect"); }
    public static Btn reconnect(Screen s) {
        return new Btn(s.width / 2 - 75, s.height - 28, 150, 20, Page.say("reconnect"), Btn.icon("item/recovery_compass_00"), () -> ConnectScreen.startConnecting(s, Minecraft.getInstance(), Live.address, Live.server, false, null));
    }
    /** The ping of one player, right against the edge of their row. */
    public static void ping(GuiGraphicsExtractor g, int right, int y, int ms) {
        String t = ms < 0 ? "?" : String.valueOf(Math.min(ms, 9999)); int c = ms < 0 ? 0xFFAAAAAA : ms < 100 ? 0xFF5CE68A : ms < 250 ? 0xFFFFE05C : 0xFFFF5C5C;
        g.pose().pushMatrix(); g.pose().translate(right - 1 - Draw.width(t) * .6f, y + 2); g.pose().scale(.6f, .6f); Draw.text(g, t, 0, 0, c); g.pose().popMatrix();
    }
    public static Component stamp(Component t) { return Component.empty().append(Component.literal("[" + LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm")) + "] ").withStyle(ChatFormatting.GRAY)).append(t); }
    /** Everything in a shulker box or other container, the same items counted together. */
    public static void inside(ItemContainerContents box, Consumer<Component> out) {
        Map<String, Integer> n = new LinkedHashMap<>(); Map<String, Component> name = new HashMap<>();
        box.nonEmptyItemCopyStream().forEach((ItemStack s) -> { String k = s.getHoverName().getString(); n.merge(k, s.getCount(), Integer::sum); name.putIfAbsent(k, s.getHoverName()); });
        n.forEach((k, v) -> out.accept(Component.empty().append(name.get(k)).append(" x" + v).withStyle(ChatFormatting.GRAY)));
    }
    /** Dropped items go after five minutes. */
    public static boolean counts(Entity e) { return More.tnt(e) || e instanceof ItemEntity && e.tickCount < 6000 && !e.hasCustomName() && Mods.on("despawn"); }
    public static Component left(Entity e) { if (More.tnt(e)) return More.fuse(e); int s = (6000 - e.tickCount) / 20; return Component.literal(String.format(Locale.ROOT, "%d:%02d", s / 60, s % 60)).withStyle(s < 30 ? ChatFormatting.RED : s < 120 ? ChatFormatting.YELLOW : ChatFormatting.GREEN); }
}
