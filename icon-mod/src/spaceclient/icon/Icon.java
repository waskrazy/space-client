package spaceclient.icon;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.OptionInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.FontDescription;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.player.Player;
import spaceclient.icon.mixin.AvatarData;

/**
 * The Space Client icon beside player names.
 *
 * Minecraft sends one byte with each player's skin settings (cape, hat, sleeves...) and servers pass it on to players nearby.
 * It has eight switches and the game uses seven. The mod uses the eighth to say "I play with Space Client", so nothing is
 * sent anywhere else and no names are collected. With the icon off, that switch stays off too.
 */
public final class Icon {
    public static final int BIT = 0x80;
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("space-client-icon.properties");
    /** Big above heads, smaller in the player list, where a row is only 9 high. */
    private static final Component BIG = glyph("\uE000"), SMALL = glyph("\uE001");
    private static Component glyph(String c) { return Component.literal(c).withStyle(Style.EMPTY.withColor(0xFFFFFF).withFont(new FontDescription.Resource(Identifier.fromNamespaceAndPath("space-client-icon", "icon")))); }
    private static final Set<UUID> SEEN = ConcurrentHashMap.newKeySet();
    private static boolean saved = load();
    private static OptionInstance<Boolean> option;

    /** The picture comes through Fabric API. Without it the mod stays quiet instead of stopping the game. */
    public static final boolean READY = FabricLoader.getInstance().isModLoaded("fabric-resource-loader-v1");

    private Icon() { }

    /** The switch in Options > Skin Customization. */
    public static OptionInstance<Boolean> option() {
        if (option == null) option = OptionInstance.createBoolean("space-client-icon.option", OptionInstance.cachedConstantTooltip(Component.translatable("space-client-icon.tooltip")), saved);
        return option;
    }

    public static boolean on() { return option == null ? saved : option.get(); }

    /** Called when the game is about to tell the server about the skin settings, which also happens when the options screen closes. */
    public static int mark(int parts) {
        boolean on = on();
        if (on != saved) { saved = on; save(on); }
        return on ? parts | BIT : parts & ~BIT;
    }

    public static boolean has(Player p) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null && p.getUUID().equals(mc.player.getUUID())) return on();
        boolean yes = (p.getEntityData().get(AvatarData.parts()) & BIT) != 0;
        if (yes) SEEN.add(p.getUUID()); else SEEN.remove(p.getUUID());
        return yes;
    }

    /** For the player list, which also shows players who are too far away to look at. */
    public static boolean has(UUID id) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null && id.equals(mc.player.getUUID())) return on();
        Player p = mc.level == null ? null : mc.level.getPlayerByUUID(id);
        return p != null ? has(p) : SEEN.contains(id);
    }

    public static Component before(Component name) { return with(BIG, name); }
    public static Component inList(Component name) { return with(SMALL, name); }
    private static Component with(Component glyph, Component name) { return !READY ? name : Component.empty().append(glyph).append(" ").append(name); }

    private static boolean load() {
        Properties p = new Properties();
        try (Reader r = Files.newBufferedReader(FILE)) { p.load(r); } catch (IOException | IllegalArgumentException e) { return true; }
        return !"off".equals(p.getProperty("icon"));
    }

    private static void save(boolean on) {
        Properties p = new Properties();
        p.setProperty("icon", on ? "on" : "off");
        try { Files.createDirectories(FILE.getParent()); try (Writer w = Files.newBufferedWriter(FILE)) { p.store(w, "Space Client icon beside your name: on or off"); } } catch (IOException e) { System.err.println("[Space Client icon] Couldn't save the setting: " + e.getMessage()); }
    }
}
