package spaceclient.menu;

import java.awt.image.BufferedImage;
import java.io.InputStream;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.resources.Identifier;

/**
 * The screen while Minecraft starts: the rocket, SPACE CLIENT and a loading bar on black.
 * The game's fonts and packs are not loaded yet, so the name is a picture from this mod. It uses only Conf, not Mods, for the same reason.
 */
public final class Boot {
    private static Boolean on; private static String logo, blank; private static int wide, tall;
    public static int drawn;
    private Boot() { }

    /** If anything is missing, Minecraft's own screen stays. */
    public static boolean on() {
        if (on == null) try { on = !"off".equals(Conf.get("startup")); } catch (Throwable e) { on = false; }
        return on;
    }
    private static boolean ready() {
        if (!on()) return false;
        if (logo == null) try (InputStream i = Boot.class.getResourceAsStream("/assets/space-client-menu/textures/gui/boot.png")) {
            BufferedImage b = Pics.read(i.readAllBytes()); wide = b.getWidth(); tall = b.getHeight(); blank = Pics.put("boot.blank", new BufferedImage(2, 2, BufferedImage.TYPE_INT_ARGB)); logo = Pics.put("boot.logo", b);
        } catch (Throwable e) { System.err.println("Space Client: the startup picture is missing: " + e); on = false; }
        return on;
    }
    /** Takes the place of the game's logo. */
    public static Identifier logo(Identifier was) { return ready() ? Identifier.parse(blank) : was; }

    /** One pixel of the picture is a whole number of screen pixels, so it stays sharp. Here it counts as 8 steps, so the bar can move smoothly. */
    public static boolean draw(GuiGraphicsExtractor g, float progress, float alpha) {
        if (!ready()) return false;
        float per = Minecraft.getInstance().getWindow().getWidth() / (float) Math.max(1, g.guiWidth()); int k = Math.max(1, Math.round(g.guiWidth() * per * .32f / wide)); float s = k / per / 8; int w = wide * 8, h = tall * 8, y = h + 48;
        var p = g.pose(); p.pushMatrix(); p.translate((g.guiWidth() - w * s) / 2, (g.guiHeight() - (y + 8) * s) / 2); p.scale(s, s);
        Draw.pic(g, logo, 0, 0, w, h); bar(g, y, w, 0xFF262A3C); int f = Math.round(w * Math.clamp(progress, 0, 1)); if (f > 5) bar(g, y, f, 0xFFFFFFFF);
        int a = Math.round(255 * (1 - Math.clamp(alpha, 0, 1))); if (a > 0) g.fill(-8, -8, w + 8, y + 16, a << 24); // the logo goes dark before the menu comes in
        p.popMatrix(); drawn++; return true;
    }
    private static void bar(GuiGraphicsExtractor g, int y, int w, int c) { g.fill(2, y, w - 2, y + 8, c); g.fill(0, y + 2, 2, y + 6, c); g.fill(w - 2, y + 2, w, y + 6, c); }
}
