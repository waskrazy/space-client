package spaceclient.menu;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.input.InputWithModifiers;
import net.minecraft.network.chat.Component;

/** A button with its own look. Tab, Enter and the narrator work as on any other button. */
public class Btn extends AbstractButton {
    public interface Look { void draw(GuiGraphicsExtractor g, Btn b, boolean hot); }
    private final Runnable press; private final Look look;
    public Btn(int x, int y, int w, int h, String label, Look look, Runnable press) { super(x, y, w, h, Component.literal(label)); this.look = look; this.press = press; }
    @Override public void onPress(InputWithModifiers i) { press.run(); }
    @Override protected void extractContents(GuiGraphicsExtractor g/*P*/) { look.draw(g, this, active && (isHovered() || isFocused())); }
    @Override protected void updateWidgetNarration(NarrationElementOutput o) { defaultButtonNarrationText(o); }
    boolean lit() { return active && (isHovered() || isFocused()); }
    String label() { return getMessage().getString(); }
    private void words(GuiGraphicsExtractor g, int room) { Draw.mid(g, Draw.fit(label(), getWidth() - room), getX() + getWidth() / 2, getY() + (getHeight() - 8) / 2, active ? Draw.WHITE : 0xFF7A819C); }
    private void pic(GuiGraphicsExtractor g, String p) { Draw.pic(g, p, getX() + 6, getY() + (getHeight() - 16) / 2, 16, 16); }
    static void plain(GuiGraphicsExtractor g, Btn b, boolean hot) { Draw.round(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot ? 0xF03A4576 : 0xE01C2340); b.words(g, 6); }
    static Look icon(String p) { return (g, b, hot) -> { Draw.round(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot ? 0xF03A4576 : 0xD0141A30); b.words(g, 48); b.pic(g, p); }; }
    static Look glowing(String p) {
        return (g, b, hot) -> { Draw.glow(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot ? 0xFF9A7DFF : Draw.ACCENT, hot ? 0xFF6FC4FF : 0xFF3B8FF0); b.words(g, 48); b.pic(g, p); };
    }
    /** A dark tile with a white box on it, and the name under it when there is room. */
    static void packs(GuiGraphicsExtractor g, Btn b, boolean hot) {
        int th = Math.min(24, b.getHeight()), x = b.getX() + b.getWidth() / 2, y = b.getY(), i = x - 7, j = y + (th - 13) / 2, c = Draw.WHITE; Draw.round(g, x - 14, y, 28, th, hot ? 0xF04A5688 : 0xE01C2340);
        g.fill(i, j, i + 14, j + 1, c); g.fill(i, j + 1, i + 1, j + 4, c); g.fill(i + 13, j + 1, i + 14, j + 4, c); g.fill(i, j + 4, i + 14, j + 5, c);
        g.fill(i + 1, j + 5, i + 2, j + 12, c); g.fill(i + 12, j + 5, i + 13, j + 12, c); g.fill(i + 1, j + 12, i + 13, j + 13, c); g.fill(i + 5, j + 7, i + 9, j + 8, c);
        if (b.getHeight() > th) { Draw.round(g, b.getX(), y + th + 2, b.getWidth(), 13, hot ? 0xF03A4576 : 0xC0141A30); Draw.mid(g, b.label().toUpperCase(), x, y + th + 5, c); }
    }
    /** The green or grey switch on a card. */
    static Look toggle(Mod m) {
        return (g, b, hot) -> {
            boolean on = m.on(); int c = on ? Draw.GREEN : Draw.OFF; Draw.round(g, b.getX(), b.getY(), b.getWidth(), b.getHeight(), hot ? Draw.mix(c, 0xFFFFFFFF, .15f) : c);
            Draw.mid(g, Page.say(on ? "enabled" : "disabled"), b.getX() + b.getWidth() / 2, b.getY() + (b.getHeight() - 7) / 2, on ? Draw.WHITE : Draw.SOFT);
        };
    }
}
