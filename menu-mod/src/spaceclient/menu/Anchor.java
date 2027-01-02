package spaceclient.menu;

import java.util.function.Consumer;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Essential puts its menu next to Minecraft's own buttons and finds them by their words. Our screens have other buttons,
 * so real ones that nobody sees stand where its menu should go.
 */
public final class Anchor {
    static final boolean ESSENTIAL = FabricLoader.getInstance().isModLoaded("essential") || FabricLoader.getInstance().isModLoaded("essential-container");
    private Anchor() { }
    static void put(Consumer<AbstractWidget> add, String key, int x, int y, int w) { add.accept(new Ghost(key, x, y, w)); }
    private static final class Ghost extends Button {
        Ghost(String key, int x, int y, int w) { super(x, y, w, 20, Component.translatable(key), q -> { }, DEFAULT_NARRATION); visible = false; active = false; }
        @Override protected void extractContents(net.minecraft.client.gui.GuiGraphicsExtractor g/*P*/) { }
    }
    /** Our panel needs room for Essential at both sides. On a small window Minecraft's own pause menu is kept. */
    public static boolean panel(Screen s) { return Mods.on("pausemenu") && (!ESSENTIAL || s.width >= 420); }
    static void pause(Screen s, Consumer<AbstractWidget> add, boolean own) {
        if (!ESSENTIAL) return; int x = s.width / 2 - 102, y = s.height / 4 + 8; put(add, "menu.returnToGame", x, y, 204); put(add, own ? "menu.returnToMenu" : "menu.disconnect", x, y + 96, 204);
    }
    static void title(Consumer<AbstractWidget> add, int x, int y, int w, int low) { if (!ESSENTIAL) return; put(add, "menu.singleplayer", x, y, w); put(add, "menu.multiplayer", x, y + 24, w); put(add, "menu.quit", x + w / 2 + 2, low, w / 2 - 2); }
}
