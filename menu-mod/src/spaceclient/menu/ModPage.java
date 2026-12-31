package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import java.util.function.Supplier;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.network.chat.Component;

/** The settings of one mod. */
public class ModPage extends Page {
    private final Mod m; private Opt waiting; private int x0, w;
    public ModPage(Screen back, Mod m) { super(back, Component.literal(m.name)); this.m = m; }
    @Override public void onClose() { open(back); }
    @Override protected void init() {
        w = Math.min(width - 24, 300); x0 = (width - w) / 2; int y = 72;
        List<Opt> all = new ArrayList<>(m.opts); all.add(m.toggle); int step = Math.min(20, (height - 104) / (all.size() + 1));
        for (Opt o : all) {
            row(y, o.label(), () -> waiting == o ? say("press") : o.shown(), () -> { if (o.key() != null) waiting = o; else o.set().accept((o.get().getAsInt() + 1) % o.values().length); }); y += step;
        }
        if (m.hud != null) { row(y, say("place"), () -> say(Conf.get(m.id + ".at") == null ? "auto" : "reset"), () -> Conf.set(m.id + ".at", null)); y += step; }
        int bw = (w - 6) / 2, by = height - 26;
        addRenderableWidget(new Btn(x0, by, bw, 18, m.name, Btn.toggle(m), () -> m.on(!m.on()))); addRenderableWidget(new Btn(x0 + bw + 6, by, bw, 18, say("done"), Btn::plain, this::onClose));
    }
    private void row(int y, String label, Supplier<String> value, Runnable press) {
        addRenderableWidget(new Btn(x0, y, w, 18, label, (g, b, hot) -> {
            Draw.round(g, x0, b.getY(), w, 18, hot ? Draw.CARD_HOT : Draw.CARD); Draw.text(g, label, x0 + 7, b.getY() + 5, Draw.WHITE);
            String s = value.get(); int c = 0xFF9DB4FF; for (int i = 0; i < Draw.COLOR_NAMES.length; i++) if (label.equals("Color") && Draw.COLOR_NAMES[i].equals(s)) c = Draw.COLORS[i];
            Draw.text(g, s, x0 + w - 7 - Draw.width(s), b.getY() + 5, c);
        }, press));
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.round(g, x0 - 8, 4, w + 16, height - 8, Draw.PANEL); Draw.pic(g, m.icon, x0, 12, 32, 32); Draw.text(g, m.name, x0 + 40, 14, Draw.WHITE);
        int y = 27; for (var l : font.split(Component.literal(m.text), w - 42)) { g.text(font, l, x0 + 40, y, Draw.SOFT, false); y += 10; }
    }
    @Override public boolean keyPressed(KeyEvent e) {
        if (waiting == null) return super.keyPressed(e);
        if (e.key() == InputConstants.KEY_ESCAPE) waiting.bind(0, say("none")); else waiting.bind(e.key(), InputConstants.getKey(e).getDisplayName().getString());
        waiting = null; return true;
    }
}
