package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.util.*;
import net.minecraft.client.*;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.phys.Vec3;

/** Keeps count of what happens in the game, twenty times a second. */
public final class Live {
    static final Opt MENU_KEY = Opt.key("menu", "Open menu key", InputConstants.KEY_RSHIFT, "Right Shift");
    static final Opt LOOK_KEY = Opt.key("look", "Hold this key", InputConstants.KEY_LALT, "Left Alt");
    static final Opt WATCH_KEY = Opt.key("watch", "Start and stop key", InputConstants.KEY_K, "K");
    static final long START = System.currentTimeMillis();
    private static final ArrayDeque<Long> left = new ArrayDeque<>(), right = new ArrayDeque<>();
    private static final Map<String, Boolean> down = new HashMap<>();
    static int combo; static double reach, speed; static long lastHit, watchStart, watchSum, busy = START; static String death;
    public static ServerData server; public static ServerAddress address;
    private static Vec3 was; private static Object world; private static boolean dead, riding, ready;
    private static CameraType before, rideBefore; private static int hurt, slot; private static float health;
    private Live() { }

    public static void click(int button) {
        long t = System.currentTimeMillis(); busy = t;
        if (button == InputConstants.MOUSE_BUTTON_LEFT) left.add(t); else if (button == InputConstants.MOUSE_BUTTON_RIGHT) right.add(t);
    }
    static int cps(boolean r) { ArrayDeque<Long> q = r ? right : left; long t = System.currentTimeMillis() - 1000; while (!q.isEmpty() && q.peek() < t) q.poll(); return q.size(); }
    public static void hit(Entity e) {
        Minecraft mc = Minecraft.getInstance(); long t = System.currentTimeMillis(); if (mc.player == null) return;
        if (mc.hitResult != null) reach = mc.player.getEyePosition().distanceTo(mc.hitResult.getLocation());
        if (e instanceof LivingEntity l && l.hurtTime == 0) combo = t - lastHit > 3000 ? 1 : combo + 1;
        lastHit = t;
    }
    static long watch() { return watchSum + (watchStart == 0 ? 0 : System.currentTimeMillis() - watchStart); }
    static void clearWatch() { watchStart = watchSum = 0; }
    static boolean held(Opt k) { return k.code() > 0 && InputConstants.isKeyDown(k.code()); }
    static boolean pressed(Opt k) { boolean d = held(k), old = down.getOrDefault(k.key(), false); down.put(k.key(), d); return d && !old; }

    public static void tick(Minecraft mc) {
        if (!ready && mc.gui.overlay() == null) { ready = true; Boost.ready(); }
        boolean free = mc.gui.screen() == null && mc.gui.overlay() == null, menu = pressed(MENU_KEY), watch = pressed(WATCH_KEY);
        if (mc.player == null || mc.level == null) {
            if (before != null) mc.options.setCameraType(before); else if (riding && rideBefore != null) mc.options.setCameraType(rideBefore);
            More.left(); Home.tick(mc); was = null; world = null; before = rideBefore = null; riding = false; return;
        }
        Recent.stop(); if (mc.getSingleplayerServer() != null) { server = null; address = null; }
        if (world != mc.level) { world = mc.level; was = null; }
        if (free && menu) { Page.open(new MovePage(null, true)); return; }
        for (Mod m : Mods.ALL) if (m.toggle.code() > 0 && pressed(m.toggle) && free) { m.on(!m.on()); mc.gui.hud.setOverlayMessage(net.minecraft.network.chat.Component.literal(m.name + ": " + Page.say(m.on() ? "enabled" : "disabled")), false); }
        More.tick(mc, free);
        if (free && watch && Mods.on("stopwatch")) { if (watchStart == 0) watchStart = System.currentTimeMillis(); else { watchSum = watch(); watchStart = 0; } }

        Vec3 p = mc.player.position(); if (was != null) speed = Math.hypot(p.x - was.x, p.z - was.z) * 20; was = p;
        boolean now = mc.player.isDeadOrDying(); if (now && !dead) death = (int) Math.floor(p.x) + ", " + (int) Math.floor(p.y) + ", " + (int) Math.floor(p.z); dead = now;
        if (mc.player.hurtTime > hurt || System.currentTimeMillis() - lastHit > 3000) combo = 0; hurt = mc.player.hurtTime;
        int s = mc.player.getInventory().getSelectedSlot(); if (s != slot || mc.player.getHealth() != health || !free) busy = System.currentTimeMillis(); slot = s; health = mc.player.getHealth();

        boolean look = free && Mods.on("snaplook") && held(LOOK_KEY);
        if (look && before == null) { before = mc.options.getCameraType(); mc.options.setCameraType(Mods.get("snaplook").opt("View") == 0 ? CameraType.THIRD_PERSON_FRONT : CameraType.THIRD_PERSON_BACK); }
        else if (!look && before != null) { mc.options.setCameraType(before); before = null; }
        boolean ride = Mods.on("autoperspective") && (mc.player.getVehicle() != null || mc.player.isFallFlying());
        if (ride && !riding) { rideBefore = mc.options.getCameraType(); mc.options.setCameraType(CameraType.THIRD_PERSON_BACK); }
        else if (!ride && riding && rideBefore != null) mc.options.setCameraType(rideBefore);
        riding = ride;
    }
    /** True when the bars at the bottom may hide. They always come back when health is low. */
    public static boolean quiet() {
        Minecraft mc = Minecraft.getInstance(); if (mc.player == null || !Mods.on("autohide") || mc.player.getHealth() <= mc.player.getMaxHealth() / 2) return false;
        return System.currentTimeMillis() - busy > new int[]{5, 10, 20}[Mods.get("autohide").opt("After")] * 1000L;
    }
}
