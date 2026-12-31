package spaceclient.menu;

import com.mojang.blaze3d.platform.InputConstants;
import java.io.File;
import java.util.*;
import net.minecraft.ChatFormatting;
import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.gizmos.*;
import net.minecraft.network.chat.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.item.*;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.item.*;
import net.minecraft.world.level.LightLayer;
import net.minecraft.world.phys.Vec3;

/** What the newer mods do. The list of them is in Mods. */
public final class More {
    static final Opt ZOOM_KEY = Opt.key("zoom", "Hold this key", InputConstants.KEY_Z, "Z"), FREE_KEY = Opt.key("free", "Hold this key", InputConstants.KEY_GRAVE, "`"), WAY_KEY = Opt.key("way", "Add one here key", InputConstants.KEY_N, "N"), PHOTO_KEY = Opt.key("photo", "Take a photo key", InputConstants.KEY_F9, "F9"), RUN_KEY = Opt.key("run", "Turn sprint on or off", InputConstants.KEY_I, "I");
    private static float yaw, pitch, near; private static boolean free; private static CameraType before; static boolean run = true;
    private static double mx, my; private static int photo; private static long lastTime; private static double tps; private static int hurtAt = -100, hurt; private static boolean air; static String jump;
    private More() { }
    private static Minecraft mc() { return Minecraft.getInstance(); }

    // ---- looking around
    /** Every mouse move that would turn the player. True means only the view turns. */
    public static boolean turn(Entity e, double x, double y) {
        if (e != mc().player) return false; mx += x; my += y; if (!free) return false;
        yaw += (float) x * .15f; pitch = Math.clamp(pitch + (float) y * .15f, -90, 90); return true;
    }
    public static float yaw(float v) { return free ? mc().options.getCameraType() == CameraType.THIRD_PERSON_FRONT ? yaw + 180 : yaw : v; }
    public static float pitch(float v) { return free ? pitch : v; }
    public static float zoom(float fov) { boolean z = Mods.on("zoom") && mc().gui.screen() == null && Live.held(ZOOM_KEY); float to = z ? new float[]{2, 3, 4, 6, 10}[Mods.get("zoom").opt("Zoom")] : 1; near = near < 1 || Mods.get("zoom").opt("Smooth") == 1 ? to : near + (to - near) * .12f; return near > 1.01f ? fov / near : fov; }

    // ---- twenty times a second
    static void tick(Minecraft mc, boolean open) {
        var p = mc.player; boolean f = open && Mods.on("perspective") && Live.held(FREE_KEY);
        if (f && !free) { yaw = p.getYRot(); pitch = p.getXRot(); before = mc.options.getCameraType(); if (before.isFirstPerson()) mc.options.setCameraType(CameraType.THIRD_PERSON_BACK); } else if (!f && free && before != null) mc.options.setCameraType(before); free = f;
        if (Live.pressed(RUN_KEY) && open && Mods.on("sprint")) run = !run;
        if (open && run && Mods.on("sprint")) mc.options.keySprint.setDown(true);
        if (p.hurtTime > hurt) hurtAt = p.tickCount; hurt = p.hurtTime; boolean up = !p.onGround(); if (up && !air && p.getDeltaMovement().y > .2 && p.tickCount - hurtAt < 12) { int late = p.tickCount - hurtAt; jump = late <= 1 ? "Perfect jump" : "Jumped " + late + " ticks late"; } air = up;
        if (Live.pressed(PHOTO_KEY) && open && Mods.on("photo")) photo = 4;
        if (photo > 0 && --photo == 1) Screenshot.grab(new File("."), null, mc.gameRenderer.mainRenderTarget(), 1, t -> { if (mc.player != null) mc.execute(() -> mc.gui.hud.getChat().addClientSystemMessage(t)); });
        if (Live.pressed(WAY_KEY) && open && Mods.on("waypoints")) { Ways.add(null, p.blockPosition()); mc.gui.hud.setOverlayMessage(Component.literal("Waypoint added"), false); }
        world(mc);
    }
    static void left() { free = false; before = null; photo = 0; jump = null; lastTime = 0; }
    /** While a photo is taken, nothing is drawn over the world. */
    public static boolean clean() { return photo > 0 && Mods.get("photo").opt("Hide") == 0; }
    public static void time() { long t = System.nanoTime(); if (lastTime != 0) { double now = Math.min(20, 20e9 / Math.max(1, t - lastTime)); tps = tps == 0 ? now : tps * .7 + now * .3; } lastTime = t; }
    static String tps() { return lastTime == 0 || tps == 0 ? null : String.format(Locale.ROOT, "%.1f TPS", tps); }

    // ---- drawn in the world
    private static void world(Minecraft mc) {
        boolean ways = Mods.on("waypoints"), loot = Mods.on("beams"), light = Mods.on("light"); if (!ways && !loot && !light) return;
        try (var all = mc.collectPerTickGizmos()) {
            var p = mc.player; Vec3 eye = p.getEyePosition();
            if (ways) for (Ways.Way w : Ways.here()) {
                Vec3 at = Vec3.atBottomCenterOf(w.at()); double d = at.distanceTo(p.position()); Vec3 far = d > 60 ? eye.add(at.subtract(eye).scale(60 / d)) : at; int c = Mods.get("waypoints").color(); // far ones are drawn nearer, in the same direction
                if (Mods.get("waypoints").opt("Beam") == 0) Gizmos.line(far, far.add(0, 40, 0), c, 4).setAlwaysOnTop();
                Gizmos.billboardText(w.name() + " (" + Math.round(d) + " m)", far.add(0, 2.4, 0), TextGizmo.Style.forColorAndCentered(c).withScale((float) Math.max(.5, Math.min(d, 60) * .035))).setAlwaysOnTop();
            }
            if (loot) { float tall = new float[]{1, 2, 4}[Mods.get("beams").opt("Height")]; boolean rare = Mods.get("beams").opt("For") == 1; for (ItemEntity e : mc.level.getEntitiesOfClass(ItemEntity.class, p.getBoundingBox().inflate(24))) { Rarity r = e.getItem().getRarity(); if (rare && r == Rarity.COMMON) continue; var tc = net.minecraft.network.chat.TextColor.fromLegacyFormat(r.color()); Integer c = tc == null ? null : tc.getValue(); Gizmos.line(e.position(), e.position().add(0, tall, 0), 0xC0000000 | (c == null ? 0xFFFFFF : c), 5); } }
            if (light) {
                Mod m = Mods.get("light"); int n = new int[]{5, 8, 11}[m.opt("Distance")]; BlockPos o = p.blockPosition();
                for (BlockPos b : BlockPos.betweenClosed(o.offset(-n, -4, -n), o.offset(n, 2, n))) {
                    BlockPos under = b.below(); if (!mc.level.getBlockState(b).getCollisionShape(mc.level, b).isEmpty() || !mc.level.getFluidState(b).isEmpty() || !mc.level.getBlockState(under).isFaceSturdy(mc.level, under, net.minecraft.core.Direction.UP)) continue;
                    int l = mc.level.getBrightness(LightLayer.BLOCK, b); boolean dark = l == 0; if (!dark && m.opt("Show") == 1) continue; int c = dark ? 0xFFFF4A4A : l < 8 ? 0xFFFFD84A : 0xFF5CE68A;
                    if (m.opt("Show") == 1) Gizmos.rect(new Vec3(b.getX() + .1, b.getY() + .02, b.getZ() + .1), new Vec3(b.getX() + .9, b.getY() + .02, b.getZ() + .9), net.minecraft.core.Direction.UP, GizmoStyle.fill(0x70FF4A4A)); else Gizmos.billboardText(String.valueOf(l), Vec3.atBottomCenterOf(b).add(0, .2, 0), TextGizmo.Style.forColorAndCentered(c).withScale(.35f));
                }
            }
        }
    }

    // ---- boxes on the screen
    private static void key(GuiGraphicsExtractor g, String s, int x, int y, int w, int h, boolean on, int c) { g.fill(x, y, x + w, y + h, on ? 0xB0FFFFFF & (0xFF000000 | c) | 0x90000000 : 0x70000000); Draw.mid(g, s, x + w / 2, y + (h - 8) / 2, on ? 0xFF101528 : c); }
    static Mod.Box keys(Mod m) {
        var o = mc().options; int c = m.color(); boolean clicks = m.opt("Mouse buttons") == 0, space = m.opt("Space bar") == 0; int h = 41 + (clicks ? 22 : 0) + (space ? 14 : 0);
        return new Mod.Box(65, h, g -> {
            key(g, "W", 22, 0, 21, 20, o.keyUp.isDown(), c); key(g, "A", 0, 21, 21, 20, o.keyLeft.isDown(), c); key(g, "S", 22, 21, 21, 20, o.keyDown.isDown(), c); key(g, "D", 44, 21, 21, 20, o.keyRight.isDown(), c); int y = 42;
            if (clicks) { key(g, "LMB", 0, y, 32, 20, o.keyAttack.isDown(), c); key(g, "RMB", 33, y, 32, 20, o.keyUse.isDown(), c); y += 21; } if (space) key(g, "---", 0, y, 65, 13, o.keyJump.isDown(), c);
        });
    }
    static Mod.Box mouse(Mod m) {
        int c = m.color(); return new Mod.Box(44, 44, g -> { g.fill(0, 0, 44, 44, 0x70000000); g.fill(21, 4, 22, 40, 0x40FFFFFF); g.fill(4, 21, 40, 22, 0x40FFFFFF); mx *= .8; my *= .8; int x = 21 + (int) Math.clamp(mx * .25, -18, 18), y = 21 + (int) Math.clamp(my * .25, -18, 18); g.fill(x - 2, y - 2, x + 3, y + 3, c); });
    }
    static Mod.Box count(Mod m, List<Item> what) {
        var v = mc().player.getInventory(); List<ItemStack> l = new ArrayList<>(); List<Integer> n = new ArrayList<>(); for (Item i : what) { int k = 0; for (int s = 0; s < v.getContainerSize(); s++) if (v.getItem(s).is(i)) k += v.getItem(s).getCount(); if (k > 0) { l.add(new ItemStack(i)); n.add(k); } }
        if (l.isEmpty()) return null; int w = 24; for (int k : n) w = Math.max(w, 26 + Draw.width(String.valueOf(k))); int full = w, h = l.size() * 17 + 2; boolean bg = m.opt("Background") == 0;
        return new Mod.Box(full, h, g -> { if (bg) g.fill(0, 0, full, h, 0x70000000); for (int i = 0; i < l.size(); i++) { g.item(l.get(i), 2, 1 + i * 17); Draw.text(g, String.valueOf(n.get(i)), 21, 5 + i * 17, m.color()); } });
    }
    /** Your character on the screen. The game draws it at a real place, so work out where this box is. */
    static Mod.Box me(Mod m) {
        return new Mod.Box(42, 70, g -> {
            var p = mc().player; var s = mc().getEntityRenderDispatcher().extractEntity(p, 1); s.nameTag = null; var t = g.pose(); float k = t.m00(); int x = Math.round(t.m20()), y = Math.round(t.m21()), w = Math.round(42 * k), h = Math.round(70 * k); boolean front = m.opt("View") == 0;
            float body = p.yBodyRot; if (s instanceof net.minecraft.client.renderer.entity.state.LivingEntityRenderState l) { l.bodyRot = front ? 160 : body - p.getYRot(); if (front) l.yRot = 0; }
            g.entity(s, 30 * k, new org.joml.Vector3f(0, p.getBbHeight() / 2 + .06f, 0), new org.joml.Quaternionf().rotateZ((float) Math.PI), null, x, y, x + w, y + h);
        });
    }
    static List<String> held() {
        ItemStack i = mc().player.getMainHandItem(); if (i.isEmpty()) return List.of(); List<String> l = new ArrayList<>(); l.add(i.getHoverName().getString() + (i.getCount() > 1 ? " x" + i.getCount() : ""));
        if (i.isDamageableItem()) { int left = i.getMaxDamage() - i.getDamageValue(); l.add(left + " / " + i.getMaxDamage() + " (" + left * 100 / i.getMaxDamage() + "%)"); }
        if (Mods.get("iteminfo").opt("Enchantments") == 0) for (var e : i.getEnchantments().entrySet()) l.add(net.minecraft.world.item.enchantment.Enchantment.getFullname(e.getKey(), e.getIntValue()).getString()); return l;
    }
    /** Only what you could see yourself: in front of no wall. */
    static List<String> mobs() {
        var p = mc().player; int far = new int[]{8, 16, 32}[Mods.get("mobs").opt("Distance")]; boolean bad = Mods.get("mobs").opt("Show") == 1; Map<String, Integer> n = new TreeMap<>();
        for (Mob e : mc().level.getEntitiesOfClass(Mob.class, p.getBoundingBox().inflate(far))) if (!e.isInvisible() && (!bad || e instanceof Enemy) && p.hasLineOfSight(e)) n.merge(e.getType().getDescription().getString(), 1, Integer::sum); List<String> l = new ArrayList<>(); n.forEach((k, v) -> l.add(v + "x " + k)); return l.size() > 8 ? l.subList(0, 8) : l;
    }
    static List<String> packs() { List<String> l = new ArrayList<>(); for (var k : mc().getResourcePackRepository().getSelectedPacks()) if (k.getId().startsWith("file/")) l.add(Draw.fit(k.getTitle().getString(), 140)); Collections.reverse(l); return l.size() > 6 ? l.subList(0, 6) : l; }

    // ---- small changes to what the game does
    /** 0 leaves the weather as it is. */
    public static float rain(float v) { return !Mods.on("weather") ? v : Mods.get("weather").opt("Weather") == 0 ? 0 : 1; }
    public static float thunder(float v) { return !Mods.on("weather") ? v : Mods.get("weather").opt("Weather") == 2 ? 1 : 0; }
    public static long clock(long t) { return !Mods.on("daytime") || !mc().isSameThread() ? t : t / 24000 * 24000 + new long[]{0, 3000, 6000, 12600, 18000}[Mods.get("daytime").opt("Time")]; }
    private static final String[][] SOUNDS = {{"Rain", "weather.rain"}, {"Fireworks", "firework_rocket"}, {"Explosions", "generic.explode"}, {"Portals", "block.portal"}, {"Minecarts", "minecart"}, {"Beacons", "beacon"}};
    static Opt[] soundOpts() { return Arrays.stream(SOUNDS).map(s -> Opt.pick("sounds", s[0], 0, "Play", "Mute")).toArray(Opt[]::new); }
    public static boolean mute(String path) { if (!Mods.on("sounds")) return false; for (String[] s : SOUNDS) if (path.contains(s[1]) && Mods.get("sounds").opt(s[0]) == 1) return true; return false; }
    public static boolean toast(Object t) {
        if (!Mods.on("toasts")) return false; String n = t.getClass().getSimpleName(), k = n.startsWith("Advancement") ? "Advancements" : n.startsWith("Recipe") ? "Recipes" : n.startsWith("Tutorial") ? "Tips" : n.startsWith("System") ? "Messages" : null; return k != null && Mods.get("toasts").opt(k) == 1;
    }
    public static void tooltip(ItemStack i, List<Component> l) {
        if (!Mods.on("tooltips") || !mc().isSameThread()) return; Mod m = Mods.get("tooltips"); var food = i.get(DataComponents.FOOD);
        if (m.opt("Durability") == 0 && i.isDamageableItem() && l.stream().noneMatch(c -> c.getString().contains("/ " + i.getMaxDamage()))) l.add(Component.literal((i.getMaxDamage() - i.getDamageValue()) + " / " + i.getMaxDamage() + " left").withStyle(ChatFormatting.GRAY));
        if (m.opt("Food") == 0 && food != null) l.add(Component.literal("Fills " + food.nutrition() / 2f + " hunger").withStyle(ChatFormatting.GOLD)); if (m.opt("Item id") == 0) l.add(Component.literal(BuiltInRegistries.ITEM.getKey(i.getItem()).toString()).withStyle(ChatFormatting.DARK_GRAY));
    }
    public static Component nick(Component t) {
        if (t == null || !Mods.on("nick")) return t; String me = mc().getUser().getName(), to = new String[]{"You", "Player", "Hidden"}[Mods.get("nick").opt("Name")]; if (!t.getString().contains(me)) return t;
        return swap(t, me, to);
    }
    private static MutableComponent swap(Component t, String me, String to) { MutableComponent o = Component.literal(t.plainCopy().getString().replace(me, to)).withStyle(t.getStyle()); for (Component x : t.getSiblings()) o.append(swap(x, me, to)); return o; }
    /** Your own name, seen from outside. Null leaves it to the game. */
    public static Boolean named(Entity e) { return !Mods.on("nametags") || mc().gui.hud.isHidden() ? null : e == mc().player ? Mods.get("nametags").opt("Your name") == 0 && !mc().options.getCameraType().isFirstPerson() ? true : null : Mods.get("nametags").opt("Other players") == 1 ? false : null; }
    public static boolean tnt(Entity e) { return e instanceof PrimedTnt && Mods.on("tnt"); }
    public static Component fuse(Entity e) { int f = ((PrimedTnt) e).getFuse(); return Component.literal(Mods.get("tnt").opt("Show") == 0 ? String.format(Locale.ROOT, "%.1f", f / 20f) : f + " ticks").withStyle(f < 20 ? ChatFormatting.RED : f < 40 ? ChatFormatting.YELLOW : ChatFormatting.GREEN); }
    /** Bigger or smaller, and moved, for the hand and what it holds. */
    public static void hand(com.mojang.blaze3d.vertex.PoseStack s, boolean right) { s.pushPose(); if (!Mods.on("viewmodel")) return; Mod m = Mods.get("viewmodel"); float k = new float[]{.6f, .8f, 1, 1.2f}[m.opt("Size")], x = (m.opt("Left and right") - 2) * .12f, y = (m.opt("Up and down") - 2) * .12f; s.translate(right ? x : -x, y, 0); s.scale(k, k, k); }
    public static void flat(net.minecraft.client.renderer.entity.state.ItemEntityRenderState s) { if (Mods.on("itemphysics")) { s.ageInTicks = (float) (-10 * Math.PI); s.bobOffset = (float) (Math.PI / 2); } }
    public static void lay(net.minecraft.client.renderer.entity.state.ItemEntityRenderState s, com.mojang.blaze3d.vertex.PoseStack p) { p.pushPose(); if (!Mods.on("itemphysics")) return; float k = Mods.get("itemphysics").opt("Size") == 0 ? 1 : 1.4f; p.translate(0, .04, 0); p.rotate(new org.joml.Quaternionf().rotateY((float) (s.x * 37 + s.z * 17)).rotateX((float) (Math.PI / 2))); p.scale(k, k, k); p.translate(0, -.2, 0); }
    public static void title(GuiGraphicsExtractor g) { g.pose().pushMatrix(); if (Mods.on("titles")) { float k = new float[]{.4f, .6f, .8f, 1}[Mods.get("titles").opt("Size")], x = g.guiWidth() / 2f, y = g.guiHeight() / 2f; g.pose().translate(x, y - Mods.get("titles").opt("Height") * g.guiHeight() / 8f); g.pose().scale(k, k); g.pose().translate(-x, -y); } }
}
