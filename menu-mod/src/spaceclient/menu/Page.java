package spaceclient.menu;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.network.chat.Component;

/** A Space Client screen. The marks like P in comments are filled in by build.js, because 26.4 passes the mouse differently. */
public abstract class Page extends Screen {
    protected Screen back;
    protected Page(Screen back, Component title) { super(title); this.back = back; }
    protected void under(GuiGraphicsExtractor g, int mx, int my) { }
    @Override public void extractRenderState(GuiGraphicsExtractor g/*P*/) { int x = /*X*/, y = /*Y*/; under(g, x, y); super.extractRenderState(g/*A*/); }
    static void open(Screen s) { Minecraft.getInstance().gui.setScreen(s); }
    static String say(String key) { return Component.translatable("space-client-menu." + key).getString(); }
    @Override public void onClose() { open(back instanceof TitleScreen ? new TitleScreen() : back); }
}
