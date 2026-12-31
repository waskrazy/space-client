package spaceclient.menu;

import java.util.*;
import net.minecraft.client.*;
import net.minecraft.server.level.ParticleStatus;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.decoration.*;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;

/** The FPS boost: quicker video settings, and nothing far away that you would hardly see. The old settings come back when it is turned off. */
public final class Boost {
    public static final String[] LEVELS = {"High", "Max"};
    private static int now = -1; // -1 not looked up yet, 0 off, 1 High, 2 Max
    private Boost() { }

    public static int level() { if (now < 0) now = Conf.shared("boost", "off").equals("on") ? Math.clamp(Conf.num(Conf.shared("boost.level", ""), 1), 1, 2) : 0; return now; }
    public static boolean on() { return level() > 0; }
    public static int choice() { return Math.clamp(Conf.num(Conf.shared("boost.level", ""), 1), 1, 2); }
    public static void pick(int l) { Conf.share("boost.level", String.valueOf(l)); if (on()) { now = -1; settings(true); } }
    public static void set(boolean b) { if (b == on()) return; Conf.share("boost", b ? "on" : "off"); now = -1; settings(b); }
    /** For the speed test. */
    public static void test(int l) { Conf.share("boost.level", String.valueOf(l)); Conf.share("boost", "off"); now = -1; set(true); }
    /** The app can turn it on before the game starts, so look once when the game is ready. */
    public static void ready() { boolean done = !Conf.shared("boost.kept", "").isEmpty(); if (on() != done) settings(on()); }

    private static void settings(boolean on) {
        Options o = Minecraft.getInstance().options; boolean max = on && level() == 2, first = Conf.shared("boost.kept", "").isEmpty(); List<String> kept = new ArrayList<>();
        keep(kept, on, first, "fps", o.framerateLimit(), 260); keep(kept, on, first, "vsync", o.enableVsync(), false);
        keep(kept, on, first, "clouds", o.cloudStatus(), CloudStatus.OFF); keep(kept, on, first, "shadows", o.entityShadows(), false);
        keep(kept, on, first, "blend", o.biomeBlendRadius(), 0); keep(kept, on, first, "vignette", o.vignette(), false);
        keep(kept, on, first, "transparency", o.improvedTransparency(), false); keep(kept, on, first, "leaves", o.cutoutLeaves(), false);
        keep(kept, on, first, "fade", o.chunkSectionFadeInTime(), 0.0); keep(kept, on, first, "blur", o.menuBackgroundBlurriness(), 0);
        keep(kept, on, first, "weather", o.weatherRadius(), Math.min(5, o.weatherRadius().get())); keep(kept, on, first, "particles", o.particles(), max ? ParticleStatus.MINIMAL : ParticleStatus.DECREASED);
        keep(kept, on, first, "render", o.renderDistance(), Math.min(max ? 6 : 10, o.renderDistance().get())); keep(kept, on, first, "simulation", o.simulationDistance(), Math.min(max ? 5 : 8, o.simulationDistance().get()));
        keep(kept, on, first, "entities", o.entityDistanceScaling(), Math.min(max ? 0.5 : 0.75, o.entityDistanceScaling().get())); keep(kept, on, first, "light", o.ambientOcclusion(), max ? Boolean.FALSE : null);
        if (on) { if (first) Conf.share("boost.kept", String.join(";", kept)); } else Conf.share("boost.kept", "");
        o.save();
    }
    /** Turning on: remember what was there and set the quick value. Turning off: put back what was there. */
    private static <T> void keep(List<String> kept, boolean on, boolean first, String k, OptionInstance<T> o, T quick) {
        T was = o.get(); if (on && first) kept.add(k + "=" + (was instanceof Enum<?> e ? e.name() : was));
        T v = on ? quick : null; if (v == null) v = old(k, was); if (v != null && !v.equals(was)) o.set(v);
    }
    @SuppressWarnings({"unchecked", "rawtypes"}) private static <T> T old(String k, T like) {
        for (String s : Conf.shared("boost.kept", "").split(";")) if (s.startsWith(k + "=")) try {
            String v = s.substring(k.length() + 1);
            return (T) (like instanceof Integer ? (Object) Integer.valueOf(v) : like instanceof Double ? (Object) Double.valueOf(v) : like instanceof Boolean ? (Object) Boolean.valueOf(v) : Enum.valueOf(((Enum) like).getDeclaringClass(), v));
        } catch (IllegalArgumentException e) { return null; }
        return null;
    }

    /** Too far to matter. Players, bosses, glowing things and what you ride always show. */
    public static boolean skip(Entity e, double x, double y, double z) {
        int l = level(); if (l == 0 || e instanceof Player || e.isCurrentlyGlowing() || e.isVehicle() || e.getBbWidth() > 2.5f) return false;
        double far = e instanceof ItemEntity || e instanceof ExperienceOrb || e instanceof ArmorStand || e instanceof HangingEntity ? (l == 2 ? 16 : 28) : (l == 2 ? 32 : 56);
        return e.distanceToSqr(x, y, z) > far * far;
    }
    public static boolean skipBlock(net.minecraft.core.BlockPos p) {
        int l = level(); if (l == 0) return false; Vec3 c = Minecraft.getInstance().gameRenderer.mainCamera().position(); double far = l == 2 ? 24 : 48;
        return p.distToCenterSqr(c.x, c.y, c.z) > far * far;
    }
    public static boolean skipParticle(double x, double y, double z) {
        int l = level(); if (l == 0) return false; Vec3 c = Minecraft.getInstance().gameRenderer.mainCamera().position(); double far = l == 2 ? 10 : 20;
        return c.distanceToSqr(x, y, z) > far * far;
    }
}
