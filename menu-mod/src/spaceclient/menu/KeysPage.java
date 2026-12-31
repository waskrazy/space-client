package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.KeyEvent;
import net.minecraft.network.chat.Component;

/** Find a key by what it does or by its name, and change it. */
public class KeysPage extends Page {
    private EditBox find; private String text = ""; private int x0, w, row; private KeyMapping waiting; private final List<Btn> rows = new ArrayList<>();
    public KeysPage(Screen back) { super(back, Component.literal("Keybind Search")); }
    public static Btn button(Screen s) { return new Btn(8, 8, 90, 18, say("search"), Btn::plain, () -> open(new KeysPage(s))); }
    @Override public void onClose() { open(back); }
    @Override protected void init() {
        w = Math.min(width - 24, 340); x0 = (width - w) / 2; find = new EditBox(font, x0, 28, w, 18, Component.literal(say("search"))); find.setHint(Component.literal(say("search"))); find.setValue(text); find.setResponder(s -> { text = s; row = 0; fill(); }); addRenderableWidget(find); setInitialFocus(find);
        addRenderableWidget(new Btn(width / 2 - 60, height - 26, 120, 18, say("done"), Btn::plain, this::onClose)); fill();
    }
    private static String name(KeyMapping k) { return Component.translatable(k.getName()).getString(); }
    private List<KeyMapping> found() { String q = text.toLowerCase(Locale.ROOT).strip(); List<KeyMapping> l = new ArrayList<>(); for (KeyMapping k : minecraft.options.keyMappings) if (q.isEmpty() || name(k).toLowerCase(Locale.ROOT).contains(q) || k.getTranslatedKeyMessage().getString().toLowerCase(Locale.ROOT).equals(q)) l.add(k); return l; }
    private boolean twice(KeyMapping k) { if (k.isUnbound() || Mods.get("keysearch").opt("Mark keys used twice") == 1) return false; for (KeyMapping o : minecraft.options.keyMappings) if (o != k && o.same(k)) return true; return false; }
    private void fill() {
        for (Btn b : rows) removeWidget(b); rows.clear(); List<KeyMapping> l = found(); int n = (height - 84) / 20; row = Math.clamp(row, 0, Math.max(0, l.size() - n));
        for (int i = row; i < Math.min(l.size(), row + n); i++) {
            KeyMapping k = l.get(i); Btn b = new Btn(x0, 52 + (i - row) * 20, w, 18, name(k), (g, t, hot) -> { Draw.round(g, t.getX(), t.getY(), w, 18, hot ? Draw.CARD_HOT : Draw.CARD); String s = waiting == k ? say("press") : k.getTranslatedKeyMessage().getString(); Draw.text(g, Draw.fit(t.label(), w - 20 - Draw.width(s)), x0 + 7, t.getY() + 5, Draw.WHITE); Draw.text(g, s, x0 + w - 7 - Draw.width(s), t.getY() + 5, twice(k) ? 0xFFFF7A7A : 0xFF9DB4FF); }, () -> waiting = k);
            rows.add(b); addRenderableWidget(b);
        }
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) { Draw.round(g, x0 - 8, 4, w + 16, height - 8, Draw.PANEL); Draw.mid(g, "Keybind Search", width / 2, 12, Draw.WHITE); if (rows.isEmpty()) Draw.mid(g, "No keys found", width / 2, 70, Draw.SOFT); }
    @Override public boolean keyPressed(KeyEvent e) {
        if (waiting == null) return super.keyPressed(e);
        waiting.setKey(e.key() == InputConstants.KEY_ESCAPE ? InputConstants.UNKNOWN : InputConstants.getKey(e)); KeyMapping.resetMapping(); minecraft.options.save(); waiting = null; return true;
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}
