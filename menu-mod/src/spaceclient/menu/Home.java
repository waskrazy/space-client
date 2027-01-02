package spaceclient.menu;

import com.mojang.realmsclient.RealmsMainScreen;
import java.util.List;
import java.util.function.*;
import net.minecraft.SharedConstants;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.*;
import net.minecraft.client.gui.screens.*;
import net.minecraft.client.gui.screens.multiplayer.*;
import net.minecraft.client.gui.screens.options.*;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.PlayerSkin;

/** The two big start screens: Home, with your last games and your character at the sides, and Lobby, with your character in the middle. */
public final class Home {
    static final String[] STYLES = {"Home", "Lobby", "Classic"};
    private static final String LOGO = "space-client-menu:textures/gui/logo.png";
    private static final int GLASS = 0xC40E1330, GLASS_HOT = 0xF0262F5F;
    private static int tab = -1, chosen; private static List<Recent.Item> drawn = List.of(); private static boolean again; private static Supplier<PlayerSkin> skin;
    private Home() { }
    static int style() { return Math.clamp(Conf.num(Conf.shared("menu", ""), 0), 0, 2); }
    /** The style that fits: with Essential the two big ones need a larger window. */
    private static int shown(int w, int h) { int n = style(); return Anchor.ESSENTIAL && n < 2 && (w < 560 || h < 350) ? 2 : n; }
    static void style(int n) { Conf.share("menu", String.valueOf(n)); }
    static Supplier<PlayerSkin> skin() { Minecraft mc = Minecraft.getInstance(); if (skin == null) skin = mc.getSkinManager().createLookup(mc.getGameProfile(), true); return skin; }
    static String me() { return Minecraft.getInstance().getUser().getName(); }
    private static String word(String k) { return Component.translatable(k).getString().replace("...", "").replace("\u2026", ""); }

    // ---- looks
    static void glass(GuiGraphicsExtractor g, int x, int y, int w, int h, boolean hot) { Draw.round(g, x, y, w, h, hot ? Draw.ACCENT : 0x48B9C4F0); Draw.round(g, x + 1, y + 1, w - 2, h - 2, hot ? GLASS_HOT : GLASS); }
    private static Btn.Look look(String pic) { return (g, b, hot) -> { glass(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot); boolean tight = pic != null && Draw.width(b.label()) > b.getWidth() - 30; String t = Draw.fit(b.label(), b.getWidth() - (pic == null ? 8 : tight ? 22 : 30)); int c = b.active ? Draw.WHITE : 0xFF7A819C, tw = Draw.width(t), x = b.getX() + b.getWidth() / 2; if (pic != null) { Draw.pic(g, pic, tight ? b.getX() + 4 : x - tw / 2 - 16, b.getY() + b.getHeight() / 2 - 6, 12, 12); } Draw.text(g, t, tight ? b.getX() + 19 : x - tw / 2 + (pic == null ? 0 : 1), b.getY() + (b.getHeight() - 8) / 2, c); }; }
    /** A tall tile: the picture on top, the name under it. */
    private static Btn.Look tile(String pic) { return (g, b, hot) -> { int w = b.getWidth(), h = b.getHeight(), x = b.getX(), y = b.getY(); glass(g, x, y, w, h, hot); if (hot) g.fill(x + 6, y + h - 2, x + w - 6, y + h - 1, Draw.WHITE); int s = h > 40 ? 20 : 16; Draw.pic(g, pic, x + (w - s) / 2, y + (h - s - 13) / 2 + 1, s, s); Draw.mid(g, Draw.fit(b.label(), w - 6), x + w / 2, y + h - 13, b.active ? Draw.WHITE : 0xFF7A819C); }; }
    private static void small(Consumer<AbstractWidget> add, int x, int y, String label, GuiArt a, Runnable r) { Btn b = new Btn(x, y, 18, 18, label, (g, k, hot) -> { glass(g, k.getX(), k.getY(), 18, 18, hot); a.draw(g, k.getX() + 4, k.getY() + 4); }, r); b.setTooltip(Tooltip.create(Component.literal(label))); add.accept(b); }
    private interface GuiArt { void draw(GuiGraphicsExtractor g, int x, int y); }
    private static final GuiArt SWAP = (g, x, y) -> { g.fill(x, y + 1, x + 8, y + 3, -1); g.fill(x + 6, y, x + 7, y + 4, -1); g.fill(x + 2, y + 7, x + 10, y + 9, -1); g.fill(x + 3, y + 6, x + 4, y + 10, -1); };
    private static final GuiArt PHOTO = (g, x, y) -> { frame(g, x, y, 10, 9); g.fill(x + 2, y + 2, x + 4, y + 4, -1); g.fill(x + 5, y + 4, x + 6, y + 8, -1); g.fill(x + 4, y + 5, x + 7, y + 8, -1); g.fill(x + 3, y + 6, x + 8, y + 8, -1); };
    private static final GuiArt FULL = (g, x, y) -> { for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) { int X = x + a * 9, Y = y + b * 9; g.fill(a == 0 ? x : x + 7, Y, a == 0 ? x + 3 : x + 10, Y + 1, -1); g.fill(X, b == 0 ? y : y + 7, X + 1, b == 0 ? y + 3 : y + 10, -1); } };
    private static final GuiArt QUIT = (g, x, y) -> { for (int i = 0; i < 9; i++) { g.fill(x + i, y + i, x + i + 1, y + i + 1, -1); g.fill(x + 8 - i, y + i, x + 9 - i, y + i + 1, -1); } };
    private static final GuiArt MAN = (g, x, y) -> { g.fill(x + 3, y, x + 7, y + 4, -1); g.fill(x + 1, y + 5, x + 9, y + 7, -1); g.fill(x + 3, y + 7, x + 7, y + 10, -1); };
    private static final GuiArt GEAR = (g, x, y) -> { g.fill(x + 4, y, x + 6, y + 10, -1); g.fill(x, y + 4, x + 10, y + 6, -1); frame(g, x + 2, y + 2, 6, 6); };
    private static void frame(GuiGraphicsExtractor g, int x, int y, int w, int h) { g.fill(x, y, x + w, y + 1, -1); g.fill(x, y + h - 1, x + w, y + h, -1); g.fill(x, y + 1, x + 1, y + h - 1, -1); g.fill(x + w - 1, y + 1, x + w, y + h - 1, -1); }
    static void face(GuiGraphicsExtractor g, int x, int y, int s) { PlayerFaceExtractor.extractRenderState(g, skin().get(), x, y, s); }
    /** A server logo or world picture, or its first letter while there is none. */
    static void logo(GuiGraphicsExtractor g, Recent.Item i, int x, int y, int s) {
        String p = i == null ? null : i.logo(); if (p != null) { Draw.pic(g, p, x, y, s, s); return; }
        String n = i == null || i.name.isBlank() ? "?" : i.name.substring(0, 1).toUpperCase(); Draw.round(g, x, y, s, s, Draw.mix(0xFF2F55FF, 0xFF9A4DFF, (Math.abs(n.hashCode()) % 10) / 10f));
        float k = s / 16f; g.pose().pushMatrix(); g.pose().translate(x + s / 2f - Draw.width(n) * k / 2, y + s / 2f - 4 * k); g.pose().scale(k, k); Draw.text(g, n, 0, 0, Draw.WHITE); g.pose().popMatrix();
    }
    static void open(Screen s) { Page.open(s); }
    /** New worlds or servers were found: build the screen again, between two frames. */
    static void tick(Minecraft mc) { Recent.tick(); if (again && mc.gui.screen() instanceof TitleScreen) open(new TitleScreen()); again = false; }

    // ---- what stands on them
    public static void fill(TitleScreen s, Component no, Consumer<AbstractWidget> add) {
        Recent.load(); int st = shown(s.width, s.height); if (st == 2) { Title.fill(s, no, add); tools(s, add, s.width - 4, 4); Anchor.title(add, (s.width - 200) / 2, s.height / 4 + 20, 200, s.height / 4 + 116); return; }
        if (st == 0) home(s, no, add); else lobby(s, no, add); drawn = Recent.quick(3);
    }
    private static int tools(Screen s, Consumer<AbstractWidget> add, int right, int y) {
        Minecraft mc = Minecraft.getInstance(); int x = right - 18;
        small(add, x, y, word("menu.quit"), QUIT, mc::stop); small(add, x -= 21, y, word("options.fullscreen"), FULL, () -> { mc.options.fullscreen().set(!mc.options.fullscreen().get()); mc.options.save(); });
        small(add, x -= 21, y, Page.say("background"), PHOTO, () -> open(new BackPage(s))); small(add, x -= 21, y, Page.say("menu"), SWAP, () -> { style((style() + 1) % 3); open(new TitleScreen()); }); if (style() < 2) small(add, x -= 21, y, Page.say("character"), MAN, () -> open(new MePage(s))); return x;
    }
    private static Runnable multi(Screen s) { Minecraft mc = Minecraft.getInstance(); return () -> open(mc.options.skipMultiplayerWarning ? new JoinMultiplayerScreen(s) : new SafetyScreen(s)); }
    private static void off(Btn b, Component no) { if (no != null) { b.active = false; b.setTooltip(Tooltip.create(no)); } }

    private static void home(TitleScreen s, Component no, Consumer<AbstractWidget> add) {
        Minecraft mc = Minecraft.getInstance(); boolean wide = s.width >= 420; int w = Math.min(wide ? s.width / 3 : 200, 200), x = (s.width - w) / 2, h = s.height < 250 ? 18 : 21, gap = 4, y = top(s); tools(s, add, s.width - 4, 4);
        int half = (w - gap) / 2, tall = h * 2 + gap; add.accept(new Btn(x, y, half, tall, word("menu.singleplayer"), tile("block/grass_block_side"), () -> open(new SelectWorldScreen(s))));
        Btn m = new Btn(x + half + gap, y, w - half - gap, tall, word("menu.multiplayer"), tile("item/ender_pearl"), multi(s)); off(m, no); add.accept(m); y += tall + gap;
        Btn r = new Btn(x + half + gap, y, w - half - gap, h, "Realms", look("item/experience_bottle"), () -> open(new RealmsMainScreen(s))); off(r, no); add.accept(r);
        add.accept(new Btn(x, y, half, h, word("menu.options"), look(half < 74 ? null : "item/comparator"), () -> open(new OptionsScreen(s, mc.options)))); y += h + gap; add.accept(new Btn(x, y, w, h, "SPACE MODS", (g, b, hot) -> { Draw.glow(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot ? Draw.hot() : Draw.ACCENT, Draw.mix(Draw.ACCENT, 0xFF101530, hot ? .3f : .5f)); int tw = Draw.width(b.label()); Draw.pic(g, Draw.ROCKET, b.getX() + (b.getWidth() - tw) / 2 - 17, b.getY() + (b.getHeight() - 14) / 2, 14, 14); Draw.text(g, b.label(), b.getX() + (b.getWidth() - tw) / 2 + 2, b.getY() + (b.getHeight() - 8) / 2, Draw.WHITE); }, () -> open(new ModsPage(s))));
        if (wide) {
            int sw = Math.min(140, (s.width - w) / 2 - 16), left = Me.side() == 1 ? s.width - sw - 10 : 10, rx = Me.side() == 1 ? 10 : s.width - sw - 10, ry = s.height / 2 + 4, mh = Math.min(s.height / 2 - 34, 120); if (!Anchor.ESSENTIAL) add.accept(new Me(rx + sw / 2, ry - 4, mh, () -> open(new MePage(s))));
            add.accept(new Btn(rx, ry, sw, h, me(), (g, b, hot) -> { glass(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot); face(g, b.getX() + 5, b.getY() + (b.getHeight() - 12) / 2, 12); Draw.mid(g, Draw.fit(b.label(), sw - 26), b.getX() + sw / 2 + 6, b.getY() + (b.getHeight() - 8) / 2, Draw.WHITE); }, () -> open(new MePage(s))));
            Btn v = new Btn(rx, ry += h + gap, sw, h, Page.say("servers"), look("item/nether_star"), () -> open(new ServersPage(s))); off(v, no); add.accept(v);
            add.accept(new Btn(rx, ry += h + gap, sw, h, word("options.resourcepack"), look("item/painting"), () -> open(new PacksPage(s)))); add.accept(new Btn(rx, ry + h + gap, sw, h, Page.say("cosmetics"), look("item/leather_chestplate"), () -> open(new LooksPage(s))));
            int qy = top(s) - 4, i = 0; for (Recent.Item it : Recent.quick(3)) { Btn b = new Btn(left, qy + 23 + 31 * i++, sw, 28, it.name, (g, k, hot) -> { glass(g, k.getX(), k.getY(), sw, 28, hot); logo(g, it, k.getX() + 5, k.getY() + 5, 18); Draw.text(g, Draw.fit(it.name, sw - 42), k.getX() + 28, k.getY() + 5, Draw.WHITE); g.pose().pushMatrix(); g.pose().translate(k.getX() + 28, k.getY() + 17); g.pose().scale(.75f, .75f); Draw.text(g, Draw.fit(it.line(), (sw - 42) * 4 / 3), 0, 0, Draw.SOFT); g.pose().popMatrix(); Draw.text(g, ">", k.getX() + sw - 10, k.getY() + 10, Draw.SOFT); }, () -> it.go(s)); if (it.server != null) off(b, no); add.accept(b); }
        } else add.accept(new Btn(x, y + h + gap, w, h, word("options.resourcepack"), look("item/painting"), () -> open(new PacksPage(s))));
        Anchor.title(add, x, top(s) - 140, w, top(s) - 44); credits(s, add);
    }
    private static int top(Screen s) { return Math.max(s.height / 2 - 14, 92); }
    private static void credits(Screen s, Consumer<AbstractWidget> add) { Minecraft mc = Minecraft.getInstance(); Component l = Component.translatable("title.credits"); int w = mc.font.width(l); add.accept(new PlainTextButton(s.width - w - 2, s.height - 10, w, 10, l, b -> open(new CreditsAndAttributionScreen(s)), mc.font)); }

    private static void lobby(TitleScreen s, Component no, Consumer<AbstractWidget> add) {
        Minecraft mc = Minecraft.getInstance(); boolean wide = s.width >= 420; int left = tools(s, add, s.width - 4, 5); small(add, left - 21, 5, word("menu.options"), GEAR, () -> open(new OptionsScreen(s, mc.options)));
        String[] n = {Page.say("cosmetics"), word("options.resourcepack"), "Realms", "Space Mods"}; Runnable[] go = {() -> open(new LooksPage(s)), () -> open(new PacksPage(s)), () -> open(new RealmsMainScreen(s)), () -> open(new ModsPage(s))};
        int full = 0; for (String t : n) full += Draw.width(t) + 14; int row = wide && full < left - 130 - 21 ? 7 : 30, tx = row == 7 ? 122 : Math.max(4, (s.width - full) / 2);
        for (int i = 0; i < n.length; i++) { int tw = Draw.width(n[i]) + 10; Btn b = new Btn(tx, row, tw, 14, n[i], (g, k, hot) -> { Draw.mid(g, k.label(), k.getX() + k.getWidth() / 2, k.getY() + 3, k.active ? hot ? Draw.WHITE : 0xFFC4CBE6 : 0xFF7A819C); if (hot) g.fill(k.getX() + 4, k.getY() + 13, k.getX() + k.getWidth() - 4, k.getY() + 14, Draw.ACCENT); }, go[i]); if (i == 2) off(b, no); add.accept(b); tx += tw + 4; }
        int cw = Math.min(172, s.width - 20), ch = 124, cx = wide ? Me.side() == 2 ? 8 : s.width - cw - 8 : (s.width - cw) / 2, cy = s.height - ch - 14; if (tab < 0) tab = Recent.servers.isEmpty() ? 0 : 1; chosen = 0;
        int mh = Math.min(s.height * 5 / 9, 190); if (wide) add.accept(new Me(stand(s), s.height - 22, mh, () -> open(new MePage(s))));
        for (int i = 0; i < 2; i++) { int k = i; add.accept(new Btn(cx + 6 + i * (cw - 12) / 2, cy + 6, (cw - 12) / 2, 16, word(i == 0 ? "menu.singleplayer" : "menu.multiplayer"), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 16, tab == k ? Draw.ACCENT : hot ? 0x60FFFFFF : 0x30FFFFFF); Draw.mid(g, Draw.fit(b.label(), b.getWidth() - 6), b.getX() + b.getWidth() / 2, b.getY() + 4, Draw.WHITE); }, () -> { tab = k; chosen = 0; })); }
        Runnable all = () -> { if (tab == 0) open(new SelectWorldScreen(s)); else multi(s).run(); };
        Btn play = new Btn(cx + 6, cy + 68, cw - 12, 24, Page.say("play"), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), 24, hot ? Draw.hot() : Draw.ACCENT); g.pose().pushMatrix(); g.pose().translate(b.getX() + b.getWidth() / 2f - Draw.width(b.label()) * .7f, b.getY() + 6); g.pose().scale(1.4f, 1.4f); Draw.text(g, b.label(), 0, 0, Draw.WHITE); g.pose().popMatrix(); }, () -> { Recent.Item it = now(); if (it == null || tab == 1 && no != null) all.run(); else it.go(s); }); add.accept(play);
        for (int i = 0; i < 4; i++) { int k = i; add.accept(new Btn(cx + 6 + i * 21, cy + 99, 18, 18, Page.say("recent") + " " + (i + 1), (g, b, hot) -> { List<Recent.Item> l = list(); if (k >= l.size()) return; if (chosen == k || hot) Draw.round(g, b.getX() - 1, b.getY() - 1, 20, 20, chosen == k ? Draw.hot() : 0x90FFFFFF); logo(g, l.get(k), b.getX() + 1, b.getY() + 1, 16); }, () -> { if (k < list().size()) chosen = k; })); }
        add.accept(new Btn(cx + cw - 56, cy + 99, 50, 18, Page.say("all"), (g, b, hot) -> { glass(g, b.getX(), b.getY(), 50, 18, hot); Draw.mid(g, Draw.fit(b.label() + " " + list().size(), 46), b.getX() + 25, b.getY() + 5, Draw.WHITE); }, all));
        if (wide) { int by = s.height - 34, bx = Me.side() == 0 ? 8 : Me.side() == 1 ? Math.min(170, s.width - cw - 160) : s.width - Math.min(170, s.width - cw - 160) - 140; add.accept(new Btn(bx, by, 140, 20, Page.say("background"), look("item/painting"), () -> open(new BackPage(s)))); Btn v = new Btn(bx, by - 24, 140, 20, Page.say("servers"), look("item/nether_star"), () -> open(new ServersPage(s))); off(v, no); add.accept(v); }
        int ay = Math.min(s.height / 4 + 8, cy - 152); Anchor.title(add, s.width / 2 - 100, ay, 200, ay + 96); credits(s, add);
    }
    /** The middle of where your character stands in the Lobby. */
    private static int stand(Screen s) { if (Anchor.ESSENTIAL) return s.width / 2 - 10; int e = Math.min(s.width / 5, 110); return Me.side() == 1 ? e : Me.side() == 2 ? s.width - e : s.width / 2 - 10; }
    private static List<Recent.Item> list() { return tab == 1 ? Recent.servers : Recent.worlds; }
    private static Recent.Item now() { List<Recent.Item> l = list(); return l.isEmpty() ? null : l.get(Math.min(chosen, l.size() - 1)); }

    // ---- what is drawn behind them
    /** True when the game's own moving view should show behind. */
    public static void shade(GuiGraphicsExtractor g, int w, int h) { if (shown(w, h) == 2) g.fillGradient(0, 0, w, h, 0x30101830, 0xA0080A18); else g.fillGradient(0, 0, w, h, 0x20080A18, 0x70080A18); }
    public static void draw(GuiGraphicsExtractor g, Screen s) {
        int st = shown(s.width, s.height); if (st == 2) { Title.draw(g, s); return; } if (!drawn.equals(Recent.quick(3)) && st == 0) again = true;
        String v = SharedConstants.getCurrentVersion().name(); boolean wide = s.width >= 420;
        if (st == 0) {
            int lw = Math.min(s.width * 2 / 5, 260), lh = lw / 6, ly = top(s) - lh - 14; Draw.pic(g, Draw.ROCKET, s.width / 2 - 16, Math.max(4, ly - 34), 32, 32); Draw.pic(g, LOGO, (s.width - lw) / 2, ly, lw, lh);
            if (wide) { int sw = Math.min(140, (s.width - Math.min(s.width / 3, 200)) / 2 - 16), y = top(s) - 4, left = Me.side() == 1 ? s.width - sw - 10 : 10; glass(g, left, y, sw, 20, false); Draw.mid(g, Page.say("quickplay"), left + sw / 2, y + 6, Draw.WHITE); if (drawn.isEmpty()) Draw.mid(g, Draw.fit(Page.say("nogames"), sw), left + sw / 2, y + 30, Draw.SOFT); }
        } else {
            g.fillGradient(0, 0, s.width, 34, 0xC0080A18, 0x00080A18); Draw.pic(g, Draw.ROCKET, 5, 5, 18, 18); Draw.pic(g, LOGO, 22, 6, 96, 16); int cw = Math.min(172, s.width - 20), cx = wide ? Me.side() == 2 ? 8 : s.width - cw - 8 : (s.width - cw) / 2, cy = s.height - 138; Recent.Item i = now(); glass(g, cx, cy, cw, 124, false);
            logo(g, i, cx + 8, cy + 27, 36); String n = i == null ? Page.say("nogames") : i.name; int tx = cx + 52, tw = cw - 58; Draw.text(g, Draw.fit(n, tw), tx, cy + 33, Draw.WHITE);
            if (i != null) { boolean up = i.server == null || i.players() != null; int dx = 0; if (i.server != null) { g.fill(tx, cy + 48, tx + 4, cy + 52, up ? 0xFF3CD07A : 0xFF7A819C); dx = 8; } String sub = i.line() + (i.server != null && i.players() != null && i.server.ping > 0 ? "  " + i.server.ping + " ms" : ""); g.pose().pushMatrix(); g.pose().translate(tx + dx, cy + 47); g.pose().scale(.8f, .8f); Draw.text(g, Draw.fit(sub, (tw - dx) * 5 / 4), 0, 0, Draw.SOFT); g.pose().popMatrix(); }
            if (wide) { String me = me(); int mh = Math.min(s.height * 5 / 9, 190), w = Draw.width(me) + 26, x = stand(s) - w / 2, y = s.height - mh - 40; Draw.round(g, x - 1, y - 1, w + 2, 18, Draw.ACCENT); Draw.round(g, x, y, w, 16, 0xFF101528); face(g, x + 4, y + 3, 10); Draw.text(g, me, x + 19, y + 4, Draw.WHITE); }
        }
        int mw = Draw.markWidth(); if (mw + Draw.width(v) + Draw.width(Component.translatable("title.credits").getString()) + 20 < s.width) { Draw.mark(g, 3, s.height - 16); Draw.text(g, v, mw + 8, s.height - 12, Draw.SOFT); } else if (st == 1 || Draw.width(v) < 60) Draw.text(g, v, 2, s.height - 10, Draw.SOFT);
    }
}
