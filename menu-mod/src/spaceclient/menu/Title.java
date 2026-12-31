package spaceclient.menu;

import com.mojang.realmsclient.RealmsMainScreen;
import java.util.function.Consumer;
import net.minecraft.SharedConstants;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.PlainTextButton;
import net.minecraft.client.gui.components.Tooltip;
import net.minecraft.client.gui.screens.CreditsAndAttributionScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.gui.screens.multiplayer.SafetyScreen;
import net.minecraft.client.gui.screens.options.*;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.network.chat.Component;

/** What stands on the Space Client start screen. */
public final class Title {
    private static final String LOGO = "space-client-menu:textures/gui/logo.png";
    private Title() { }
    private static int logoHeight(Screen s) { return Math.min(64, Math.max(34, s.height / 5)); }

    public static void fill(TitleScreen s, Component noMultiplayer, Consumer<AbstractWidget> add) {
        Minecraft mc = Minecraft.getInstance(); int w = 200, x = (s.width - w) / 2, y = logoHeight(s) + Math.max(12, s.height / 9), room = s.height - 12 - y; boolean tight = room < 173; // tight: the name of the picture button shows only when pointed at
        int h = room >= 188 ? 21 : tight ? 18 : 19, gap = room >= 188 ? 4 : tight ? 2 : 3;
        String[] pics = {"block/grass_block_side", "item/ender_pearl", "item/nether_star", "item/leather_chestplate"};
        Btn[] big = {
            new Btn(x, y, w, h, Component.translatable("menu.singleplayer").getString(), Btn.icon(pics[0]), () -> Page.open(new SelectWorldScreen(s))),
            new Btn(x, y + (h + gap), w, h, Component.translatable("menu.multiplayer").getString(), Btn.icon(pics[1]), () -> Page.open(mc.options.skipMultiplayerWarning ? new JoinMultiplayerScreen(s) : new SafetyScreen(s))),
            new Btn(x, y + 2 * (h + gap), w, h, Page.say("servers"), Btn.icon(pics[2]), () -> Page.open(new ServersPage(s))),
            new Btn(x, y + 3 * (h + gap), w, h, Page.say("cosmetics"), Btn.icon(pics[3]), () -> Page.open(new SkinCustomizationScreen(s, mc.options))),
            new Btn(x, y + 4 * (h + gap), w, h, "SPACE MODS", Btn.glowing("item/firework_rocket"), () -> Page.open(new ModsPage(s)))};
        if (noMultiplayer != null) for (int i = 1; i < 3; i++) { big[i].active = false; big[i].setTooltip(Tooltip.create(noMultiplayer)); }
        for (Btn b : big) add.accept(b);
        String[] names = {"menu.options", "options.language", "menu.online", "menu.quit"}; int sy = y + 5 * (h + gap);
        String packs = Component.translatable("options.resourcepack").getString().replace("...", "").replace("\u2026", ""); int pw = tight ? 28 : Math.max(28, Draw.width(packs.toUpperCase()) + 12), ph = tight ? 18 : 39;
        Btn box = new Btn((s.width - pw) / 2, sy, pw, ph, packs, Btn::packs, () -> Page.open(new PacksPage(s)));
        if (tight) box.setTooltip(Tooltip.create(Component.literal(packs))); add.accept(box); sy += ph + 4;
        Runnable[] go = {() -> Page.open(new OptionsScreen(s, mc.options)), () -> Page.open(new LanguageSelectScreen(s, mc.options, mc.getLanguageManager())), () -> Page.open(new RealmsMainScreen(s)), mc::stop};
        int full = 3 * gap; for (int i = 0; i < 4; i++) { names[i] = i == 2 ? "Realms" : Component.translatable(names[i]).getString().replace("...", "").replace("\u2026", ""); full += Draw.width(names[i]) + 14; }
        int extra = Math.max(0, w - full) / 4, sx = (s.width - Math.max(full, full + 4 * extra)) / 2; // each as wide as its word needs, together at least as wide as the big ones
        for (int i = 0; i < 4; i++) { int sw = Draw.width(names[i]) + 14 + extra; Btn b = new Btn(sx, sy, sw, 18, names[i], Btn::plain, go[i]); if (i == 2 && noMultiplayer != null) b.active = false; add.accept(b); sx += sw + gap; }
        Component legal = Component.translatable("title.credits"); int cw = mc.font.width(legal); add.accept(new PlainTextButton(s.width - cw - 2, s.height - 10, cw, 10, legal, b -> Page.open(new CreditsAndAttributionScreen(s)), mc.font));
    }
    public static void draw(GuiGraphicsExtractor g, Screen s) {
        int h = logoHeight(s), w = h * 6; if (w > s.width - 20) { w = s.width - 20; h = w / 6; }
        Draw.pic(g, LOGO, (s.width - w) / 2, Math.max(6, s.height / 22), w, h); String v = "Minecraft " + SharedConstants.getCurrentVersion().name(), all = v + "  \u2022  Space Client"; boolean fits = Draw.width(all) + Draw.width(Component.translatable("title.credits").getString()) + 12 < s.width; Draw.text(g, fits ? all : v, 2, s.height - 10, 0xFFE8ECFA);
    }
}
