package spaceclient.menu;

import java.util.*;
import java.util.function.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.options.SkinCustomizationScreen;
import net.minecraft.network.chat.Component;

/** Where your character stands on the start screen, and what it does there. */
public class MePage extends Page {
    private int x0, w, y1, y2, y3;
    public MePage(Screen back) { super(back, Component.literal("Character")); }
    @Override protected void init() {
        boolean wide = width >= 380; int left = wide ? Math.min(170, width / 3) : 0, h = Math.min(height - 70, 200); w = Math.min(width - left - 30, 290); x0 = (width - left - w - 10) / 2 + left + 10; if (wide) addRenderableWidget(new Me(x0 - 10 - left / 2, height / 2 + h / 2, h, null));
        boolean lobby = Home.style() == 1; List<String> sides = lobby ? List.of(say("left"), say("middle"), say("right")) : List.of(say("left"), say("right")); int[] of = lobby ? new int[]{1, 0, 2} : new int[]{1, 2};
        int y = y1 = 40; y = row(y, sides, 3, () -> { int s = Me.side(); if (!lobby && s == 0) s = 2; for (int i = 0; i < of.length; i++) if (of[i] == s) return i; return 0; }, i -> Conf.share("me.side", "" + of[i]));
        y2 = y + 16; y = row(y2, Me.EMOTES, 4, Me::emote, i -> Conf.share("me.emote", "" + i)); y3 = y + 16; row(y3, Me.MOVES, 4, Me::move, i -> Conf.share("me.move", "" + i));
        int b = (w - 6) / 2; addRenderableWidget(new Btn(x0, height - 26, b, 18, say("cosmetics"), Btn::plain, () -> open(new SkinCustomizationScreen(this, minecraft.options)))); addRenderableWidget(new Btn(x0 + b + 6, height - 26, b, 18, say("done"), Btn::plain, this::onClose));
    }
    private int row(int y, List<String> l, int cols, IntSupplier now, IntConsumer set) {
        int c = Math.min(cols, l.size()), bw = (w - (c - 1) * 4) / c, bh = height < 260 ? 15 : 18; for (int i = 0; i < l.size(); i++) { int k = i; addRenderableWidget(new Btn(x0 + i % c * (bw + 4), y + i / c * (bh + 3), bw, bh, l.get(i), (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), bw, bh, now.getAsInt() == k ? Draw.ACCENT : hot ? 0xF03A4576 : 0xE01C2340); Draw.mid(g, Draw.fit(b.label(), bw - 4), b.getX() + bw / 2, b.getY() + (bh - 8) / 2, Draw.WHITE); }, () -> set.accept(k))); }
        return y + (l.size() + c - 1) / c * (bh + 3);
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        if (Pics.draw(g, width, height)) g.fill(0, 0, width, height, 0x50080A18); Draw.round(g, x0 - 10, 4, w + 20, height - 8, Draw.PANEL); Draw.mid(g, say("character"), x0 + w / 2, 11, Draw.WHITE);
        Draw.text(g, say("side"), x0, y1 - 11, Draw.SOFT); Draw.text(g, say("emote"), x0, y2 - 11, Draw.SOFT); Draw.text(g, say("animation"), x0, y3 - 11, Draw.SOFT);
    }
}