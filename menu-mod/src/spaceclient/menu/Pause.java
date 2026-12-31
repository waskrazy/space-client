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
