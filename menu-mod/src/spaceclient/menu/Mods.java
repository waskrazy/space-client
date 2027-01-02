package spaceclient.menu;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.*;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.debug.*;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.animal.equine.AbstractHorse;
import net.minecraft.world.item.*;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;

/** Every mod in the menu. The numbers after a description are the profiles it starts in: 1 Main, 2 PvP, 3 Building. */
public final class Mods {
    public static final List<Mod> ALL = new ArrayList<>();
    private static final Map<String, Mod> BY = new HashMap<>();
    private Mods() { }
    public static Mod get(String id) { return BY.get(id); }
    public static boolean on(String id) { Mod m = BY.get(id); return m != null && m.on(); }

    // ---- ways to add one
    private static Mod add(Mod m) { ALL.add(m); BY.put(m.id, m); return m; }
    private static Mod mod(String id, String name, String icon, String text, String on) { return add(new Mod(id, name, icon, text, on, null, null)); }
    /** One that uses a setting the game already has, so both always agree. */
    private static Mod game(String id, String name, String icon, String text, BooleanSupplier g, Consumer<Boolean> s) { return add(new Mod(id, name, icon, text, "", g, b -> { s.accept(b); mc().options.save(); })); }
    private static Mod box(String id, String name, String icon, String text, String on, Function<Mod, Mod.Box> f) { Mod m = mod(id, name, icon, text, on); m.hud = f; return m.with(Opt.pick(id, "Size", 1, "75%", "100%", "125%", "150%", "200%")); }
    private static Mod lines(String id, String name, String icon, String text, String on, Supplier<List<String>> f) {
        return box(id, name, icon, text, on, m -> Draw.lines(m, f.get())).with(Opt.pick(id, "Color", 0, Draw.COLOR_NAMES), Opt.pick(id, "Background", 0, "On", "Off"));
    }
    private static Mod line(String id, String name, String icon, String text, String on, Supplier<String> f) { return lines(id, name, icon, text, on, () -> { String s = f.get(); return s == null ? List.of() : List.of(s); }); }

    static Minecraft mc() { return Minecraft.getInstance(); }
    private static Options o() { return mc().options; }
    private static String clock(long ms) { long s = ms / 1000; return s >= 3600 ? String.format(Locale.ROOT, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.ROOT, "%d:%02d", s / 60, s % 60); }
    private static String two(double d) { return String.format(Locale.ROOT, "%.2f", d); }
    private static String roman(int n) { return n < 1 || n > 10 ? String.valueOf(n) : new String[]{"I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"}[n - 1]; }
    private static final String[] STEPS = {"0%", "10%", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%", "100%"}, FOVS = {"30", "40", "50", "60", "70", "80", "90", "100", "110"};
    private static final String[] FACING = {"South", "South-west", "West", "North-west", "North", "North-east", "East", "South-east"};

    private static Mod.Box potions(Mod m) {
        List<String> l = new ArrayList<>(), pics = new ArrayList<>();
        List<MobEffectInstance> all = new ArrayList<>(mc().player.getActiveEffects()); all.sort(Comparator.comparing((MobEffectInstance e) -> e.getEffect().value().getDisplayName().getString()));
        for (MobEffectInstance e : all) {
            l.add(e.getEffect().value().getDisplayName().getString() + (e.getAmplifier() > 0 ? " " + roman(e.getAmplifier() + 1) : "") + " " + (e.isInfiniteDuration() ? "\u221e" : clock(e.getDuration() * 50L)));
            var i = net.minecraft.client.gui.Hud.getMobEffectSprite(e.getEffect()); pics.add(i.getNamespace() + ":textures/" + i.getPath() + ".png");
        }
        return Draw.lines(m, l, m.opt("Picture") == 0 ? pics : null);
    }
    static Mod.Box address(Mod m, net.minecraft.client.multiplayer.ServerData d) {
        if (d == null) return null; String p = m.opt("Logo") == 0 ? Recent.now(d).logo() : null;
        return Draw.lines(m, List.of(d.ip), m.opt("Logo") == 0 ? List.of(p == null ? "misc/unknown_server" : p) : null);
    }

    static {
        lines("armorstatus", "Armor Status", "item/diamond_chestplate", "Shows your armor and held item with how much they have left.", "12", List::of).hud = Mods::armor;
        mod("armorbar", "Armor Bar", "item/iron_chestplate", "The armor icons above your hearts. Turn it off to hide them.", "123");
        game("attackindicator", "Attack Indicator", "item/iron_sword", "Shows when your next hit is at full strength.", () -> o().attackIndicator().get() != AttackIndicatorStatus.OFF, b -> o().attackIndicator().set(b ? AttackIndicatorStatus.CROSSHAIR : AttackIndicatorStatus.OFF))
            .with(Opt.live("Place", new String[]{"Off", "Crosshair", "Hotbar"}, () -> o().attackIndicator().get().ordinal(), n -> { o().attackIndicator().set(AttackIndicatorStatus.values()[n]); o().save(); }));
        mod("autohide", "Autohide HUD", "item/ender_eye", "Hides the hotbar and hearts when nothing happens. They come back when you do something or your health is low.", "").with(Opt.pick("autohide", "After", 1, "5 seconds", "10 seconds", "20 seconds"));
        mod("autoperspective", "Auto Perspective", "item/elytra", "Switches to the view from behind while you ride or glide.", "");
        line("blockindicator", "Block Indicator", "block/grass_block_side", "Shows the name of the block you look at.", "3", () -> mc().hitResult instanceof BlockHitResult h && h.getType() == HitResult.Type.BLOCK ? mc().level.getBlockState(h.getBlockPos()).getBlock().getName().getString() : null);
        mod("bossbar", "Boss Bar", "item/nether_star", "The bar with a boss's health. Turn it off to hide it.", "123");
        game("brightness", "Brightness", "item/glowstone_dust", "Makes dark places easier to see. Uses the game's own brightness setting.", () -> o().gamma().get() > 0.5, b -> o().gamma().set(b ? 1.0 : 0.5))
            .with(Opt.live("Brightness", STEPS, () -> (int) Math.round(o().gamma().get() * 10), n -> { o().gamma().set(n / 10.0); o().save(); }));
        game("camera", "Camera", "item/spyglass", "Keeps the camera steady: no bobbing when you walk and no shake when you're hurt.", () -> !o().bobView().get() && o().damageTiltStrength().get() == 0, b -> { o().bobView().set(!b); o().damageTiltStrength().set(b ? 0.0 : 1.0); });
        line("combo", "Combo Display", "item/blaze_powder", "Counts your hits in a row until you get hit.", "2", () -> Live.combo > 1 ? Live.combo + " hits" : null);
        line("coordinates", "Coordinates", "item/map", "Shows where you are.", "3", () -> { var p = mc().player.blockPosition(); return "XYZ " + p.getX() + " / " + p.getY() + " / " + p.getZ(); });
        line("cps", "CPS", "item/iron_nugget", "Shows how often you click each second, left and right.", "2", () -> Live.cps(false) + " | " + Live.cps(true) + " CPS");
        mod("crosshair", "Custom Crosshair", "block/target_top", "Your own crosshair. The attack indicator doesn't show at the crosshair while this is on, so put it by the hotbar.", "")
            .with(Opt.pick("crosshair", "Shape", 0, "Cross", "Dot", "Cross and dot", "T"), Opt.pick("crosshair", "Color", 4, Draw.COLOR_NAMES), Opt.pick("crosshair", "Length", 2, "2", "3", "4", "5", "6", "8"), Opt.pick("crosshair", "Gap", 2, "0", "1", "2", "3", "4"));
        mod("advancements", "Custom Advancements", "item/golden_apple", "Hides the pop-ups when you get an advancement.", "");
        mod("chat", "Custom Chat", "item/writable_book", "Puts the time before every chat message.", "");
        mod("fog", "Custom Fog", "item/feather", "Clears the haze in the distance. Fog in water and lava stays.", "");
        line("damage", "Damage Indicator", "item/redstone", "Shows the health of the animal, monster or player you look at.", "2", () -> mc().crosshairPickEntity instanceof LivingEntity e && !e.isInvisible() ? e.getName().getString() + " " + (int) Math.ceil(e.getHealth()) + " / " + (int) e.getMaxHealth() : null);
        mod("dark", "Dark Mode", "item/ink_sac", "Makes the background behind chests, the inventory and menus darker while you play.", "");
        line("death", "Death Info", "item/bone", "Remembers where you last died until you close the game.", "13", () -> Live.death == null ? null : "Last death " + Live.death);
        line("direction", "Direction", "item/compass_00", "Shows which way you face.", "3", () -> { float y = ((mc().player.getYRot() % 360) + 360) % 360; return FACING[Math.round(y / 45) % 8] + " " + Math.round(y) % 360 + "\u00b0"; });
        game("fov", "FOV Changer", "item/ender_pearl", "Keeps your view the same width when you sprint or drink a potion.", () -> o().fovEffectScale().get() == 0, b -> o().fovEffectScale().set(b ? 0.0 : 1.0))
            .with(Opt.live("Field of view", FOVS, () -> Math.clamp(Math.round((o().fov().get() - 30) / 10f), 0, 8), n -> { o().fov().set(30 + n * 10); o().save(); }));
        line("fps", "FPS", "item/clock_00", "Shows how many pictures the game draws each second.", "123", () -> mc().getFps() + " FPS");
        line("hearts", "Hearts", "item/glistering_melon_slice", "Shows your health as a number.", "2", () -> { var p = mc().player; return (int) Math.ceil(p.getHealth()) + (p.getAbsorptionAmount() > 0 ? " + " + (int) Math.ceil(p.getAbsorptionAmount()) : "") + " / " + (int) p.getMaxHealth() + " HP"; });
        add(new Mod("hitbox", "Hitbox", "item/armor_stand", "Shows the outline around animals, monsters and players. The same as F3 + B.", "", () -> mc().debugEntries.getStatus(DebugScreenEntries.ENTITY_HITBOXES) == DebugScreenEntryStatus.ALWAYS_ON,
            b -> { mc().debugEntries.setStatus(DebugScreenEntries.ENTITY_HITBOXES, b ? DebugScreenEntryStatus.ALWAYS_ON : DebugScreenEntryStatus.NEVER); mc().debugEntries.save(); }));
        mod("hit", "Hit Indicator", "item/arrow", "A small mark at the crosshair when you hit something.", "2").with(Opt.pick("hit", "Color", 1, Draw.COLOR_NAMES));
        lines("horses", "Horses", "item/saddle", "Shows how fast your horse is, how high it jumps and its health.", "13", () -> {
            if (!(mc().player.getVehicle() instanceof AbstractHorse h)) return List.of(); double j = h.getAttributeValue(Attributes.JUMP_STRENGTH);
            return List.of("Speed " + two(h.getAttributeValue(Attributes.MOVEMENT_SPEED) * 42.16) + " blocks/s", "Jump " + two(-0.1817584952 * j * j * j + 3.689713992 * j * j + 2.128599134 * j - 0.343930367) + " blocks", "Health " + (int) Math.ceil(h.getHealth()) + " / " + (int) h.getMaxHealth());
        });
        box("inventory", "Inventory", "item/bundle", "Shows what's in your inventory without opening it.", "3", Mods::inventory);
        line("itemcounter", "Item Counter", "item/egg", "Counts how many you have of the item in your hand.", "3", () -> {
            ItemStack s = mc().player.getMainHandItem(); if (s.isEmpty()) return null; int n = 0; var v = mc().player.getInventory();
            for (int i = 0; i < v.getContainerSize(); i++) if (ItemStack.isSameItem(v.getItem(i), s)) n += v.getItem(i).getCount(); return n + " x " + s.getHoverName().getString();
        });
        mod("despawn", "Item Despawn", "item/hopper", "Counts down over dropped items near you. It starts when you first see the item, so older items can go sooner.", "1");
        line("ping", "Ping", "item/repeater", "Shows how long the server takes to answer.", "123", () -> { var c = mc().getConnection(); var i = c == null ? null : c.getPlayerInfo(mc().player.getUUID()); return i == null || mc().getSingleplayerServer() != null ? null : i.getLatency() + " ms"; });
        line("playtime", "Playtime", "item/cake", "Shows how long the game has been open.", "", () -> "Played " + clock(System.currentTimeMillis() - Live.START));
        lines("potions", "Potion Effects", "item/dragon_breath", "Lists your potion effects and the time left.", "12", List::of).with(Opt.pick("potions", "Picture", 0, "Show", "Hide")).hud = Mods::potions;
        line("reach", "Reach Display", "item/stick", "Shows how far away your last hit was.", "2", () -> System.currentTimeMillis() - Live.lastHit < 5000 ? two(Live.reach) + " blocks" : null);
        mod("reconnect", "Reconnect", "item/recovery_compass_00", "Adds a button to join the same server again after you lose connection.", "123");
        line("saturation", "Saturation", "item/cooked_beef", "Shows the hidden food value that keeps you full.", "1", () -> String.format(Locale.ROOT, "Saturation %.1f", mc().player.getFoodData().getSaturationLevel()));
        mod("scoreboard", "Scoreboard", "item/paper", "The list servers show on the right. Turn it off to hide it.", "123");
        line("server", "Server Address", "item/name_tag", "Shows the server you're on.", "1", () -> null).with(Opt.pick("server", "Logo", 0, "Show", "Hide")).hud = x -> mc().getSingleplayerServer() != null ? null : address(x, mc().getCurrentServer());
        mod("shulker", "Shulker Tooltips", "item/shulker_shell", "Point at a shulker box to see everything inside, not just the first few items.", "123");
        mod("snaplook", "Snaplook", "item/golden_helmet", "Hold a key to look at yourself. Let go to switch back.", "").with(Live.LOOK_KEY, Opt.pick("snaplook", "View", 0, "From the front", "From behind"));
        line("speed", "Speed Meter", "item/sugar", "Shows how fast you move.", "", () -> two(Live.speed) + " blocks/s");
        line("stopwatch", "Stopwatch", "item/comparator", "A stopwatch. Press the key to start and stop it. Turn the mod off and on to start from zero.", "", () -> clock(Live.watch())).with(Live.WATCH_KEY);
        game("subtitles", "Subtitles", "item/goat_horn", "Shows the sounds around you as text.", () -> o().showSubtitles().get(), b -> o().showSubtitles().set(b));
        line("system", "System Resources", "block/observer_front", "Shows how much memory the game uses.", "", () -> { Runtime r = Runtime.getRuntime(); long u = r.totalMemory() - r.freeMemory(); return "Memory " + u * 100 / r.maxMemory() + "% (" + (u >> 20) + " MB)"; });
        mod("tablist", "Tablist", "item/oak_sign", "Shows each player's ping as a number in the player list.", "12");
        line("time", "Time", "item/lantern", "Shows the time on your computer.", "", () -> LocalTime.now().format(DateTimeFormatter.ofPattern(get("time").opt("Clock") == 0 ? "HH:mm" : "h:mm a", Locale.ENGLISH))).with(Opt.pick("time", "Clock", 0, "24 hours", "12 hours"));
        add(new Mod("title", "Space Menu", "item/firework_rocket", "The Space Client start screen. Turn it off to get Minecraft's own back.", "", () -> !Conf.shared("title", "on").equals("off"), b -> Conf.share("title", b ? "on" : "off"))).with(Live.MENU_KEY, Opt.live("Style", Home.STYLES, Home::style, Home::style), Opt.go("Background", "Choose", () -> Page.open(new BackPage(mc().gui.screen()))));
        if (FabricLoader.getInstance().isModLoaded("space-client-icon")) add(new Mod("icon", "Name Icon", "item/diamond", "Shows a small rocket by your name to other Space Client players.", "", IconLink::on, IconLink::set));
        newer();
        box("logo", "Space Client Logo", Draw.ROCKET, "The Space Client logo in a corner of the screen.", "123", m -> { float k = Draw.markSize(mc().getWindow().getGuiScaledWidth(), true); return new Mod.Box(Math.round(Draw.markWidth() * k), Math.round(14 * k), g -> Draw.mark(g, 0, 0, k)); }).with(Opt.pick("logo", "Corner", 0, "Bottom right", "Bottom left", "Top right"));
        ALL.sort(Comparator.comparing(m -> m.name));
    }
    private static void newer() {
        mod("looks", "Looks", "item/leather_chestplate", "Shows the hat, wings and other looks you wear. Only you see them.", "123").with(Opt.go("Choose looks", "Open", () -> Page.open(new LooksPage(mc().gui.screen()))));
        mod("startup", "Startup Screen", "item/firework_rocket", "The Space Client logo and loading bar while Minecraft starts. Turning it off counts from the next start.", "123");
        mod("pausemenu", "Pause Menu", "item/oak_door", "The Space Client menu when you press Escape. Turn it off to get Minecraft's own back.", "123");
        mod("lowfire", "Low Fire", "item/fire_charge", "Makes the flames lower when you burn, so you can see.", "").with(Opt.pick("lowfire", "Height", 1, "Lower", "Low", "Lowest"));
        line("day", "Day Counter", "item/clock_16", "Shows how many days old this world is.", "", () -> "Day " + (mc().level.getGameTime() / 24000 + 1));
        line("blocks", "Block Counter", "block/bricks", "Counts all the blocks you carry.", "", () -> { int n = 0; var v = mc().player.getInventory(); for (int i = 0; i < v.getContainerSize(); i++) if (v.getItem(i).getItem() instanceof BlockItem) n += v.getItem(i).getCount(); return n + " blocks"; });
        line("active", "Active Mods", "item/repeater", "Shows how many Space Mods are on.", "", () -> ALL.stream().filter(Mod::on).count() + " mods on");
        line("lowitem", "Durability Warning", "item/golden_pickaxe", "Warns you when the thing in your hand is almost broken.", "123", () -> { ItemStack s = mc().player.getMainHandItem(); int left = s.getMaxDamage() - s.getDamageValue(); return s.isDamageableItem() && left * 10 <= s.getMaxDamage() ? s.getHoverName().getString() + ": " + left + " left" : null; });
        add(new Mod("boost", "FPS Boost", "block/redstone_torch", "Quicker video settings, and nothing far away that you would hardly see. Players always show. Turn it off to get your old settings back.", "", Boost::on, Boost::set)).with(Opt.live("Level", Boost.LEVELS, () -> Boost.choice() - 1, n -> Boost.pick(n + 1)));
        mod("joining", "Server Loading Screen", "item/filled_map", "Shows the server's logo, name and address while you join.", "123").with(Opt.pick("joining", "Address", 0, "Show", "Hide"));
        mod("weather", "Weather Changer", "item/water_bucket", "Choose the weather you see. Only you see it.", "").with(Opt.pick("weather", "Weather", 0, "Clear", "Rain", "Thunder"));
        mod("daytime", "Time Changer", "item/clock_32", "Choose the time of day you see. Only you see it.", "").with(Opt.pick("daytime", "Time", 2, "Sunrise", "Morning", "Noon", "Sunset", "Midnight"));
        mod("zoom", "Zoom", "item/amethyst_shard", "Hold a key to look closer.", "").with(More.ZOOM_KEY, Opt.pick("zoom", "Zoom", 2, "2x", "3x", "4x", "6x", "10x"), Opt.pick("zoom", "Smooth", 0, "On", "Off"));
        mod("perspective", "Perspective", "item/spectral_arrow", "Hold a key to look around yourself while you keep walking the same way. Some servers don't allow this.", "").with(More.FREE_KEY);
        line("sprint", "Toggle Sprint", "item/diamond_boots", "Sprint without holding the key. Press the key below to turn it on or off while you play.", "", () -> get("sprint").opt("Text") == 1 ? null : More.run ? "Sprint: on" : "Sprint: off").with(More.RUN_KEY, Opt.pick("sprint", "Text", 0, "Show", "Hide"));
        mod("tnt", "TNT Timer", "block/tnt_side", "Counts down over lit TNT.", "13").with(Opt.pick("tnt", "Show", 0, "Seconds", "Ticks"));
        mod("toasts", "Toast Control", "item/bread", "Choose which pop-ups at the top right may show.", "").with(Opt.pick("toasts", "Advancements", 0, "Show", "Hide"), Opt.pick("toasts", "Recipes", 1, "Show", "Hide"), Opt.pick("toasts", "Tips", 1, "Show", "Hide"), Opt.pick("toasts", "Messages", 0, "Show", "Hide"));
        mod("tooltips", "Tooltips", "item/book", "Adds more to the text when you point at an item.", "").with(Opt.pick("tooltips", "Durability", 0, "Show", "Hide"), Opt.pick("tooltips", "Food", 0, "Show", "Hide"), Opt.pick("tooltips", "Item id", 1, "Show", "Hide"));
        tally("totem", "Totem", "item/totem_of_undying", "Counts your totems.", "2", () -> List.of(Items.TOTEM_OF_UNDYING));
        tally("uhc", "UHC Overlay", "item/golden_apple", "Counts your golden apples, golden carrots, pearls and arrows.", "", () -> List.of(Items.GOLDEN_APPLE, Items.ENCHANTED_GOLDEN_APPLE, Items.GOLDEN_CARROT, Items.ENDER_PEARL, Items.ARROW));
        line("tps", "TPS", "block/furnace_front", "Shows how fast the server runs. 20 is best.", "", More::tps);
        game("uiscale", "UI Scaling", "item/painting", "Makes menus and the hotbar bigger or smaller. Off lets the game choose.", () -> o().guiScale().get() != 0, b -> scale(b ? 3 : 0)).with(Opt.live("Scale", new String[]{"Automatic", "1", "2", "3", "4", "5"}, () -> Math.min(5, o().guiScale().get()), Mods::scale));
        mod("viewmodel", "ViewModel", "item/iron_axe", "Changes the size and place of your hand.", "").with(Opt.pick("viewmodel", "Size", 1, "60%", "80%", "100%", "120%"), Opt.pick("viewmodel", "Left and right", 2, "-2", "-1", "0", "1", "2"), Opt.pick("viewmodel", "Up and down", 2, "-2", "-1", "0", "1", "2"));
        mod("titles", "Title Tweaker", "item/oak_hanging_sign", "Makes the big text servers show smaller, or moves it up.", "").with(Opt.pick("titles", "Size", 1, "40%", "60%", "80%", "100%"), Opt.pick("titles", "Height", 0, "Middle", "Higher", "Highest"));
        mod("sounds", "Sound Filters", "item/music_disc_cat", "Mute single sounds that bother you.", "").with(More.soundOpts());
        box("playermodel", "Player Model", "item/chainmail_helmet", "Shows your character on the screen.", "", More::me).with(Opt.pick("playermodel", "View", 0, "From the front", "As you turn"));
        mod("photo", "Screenshot", "item/glow_item_frame", "Takes a photo of the world without the hotbar and text. Find it in Screenshots in the Space Client app.", "123").with(More.PHOTO_KEY, Opt.pick("photo", "Hide", 0, "Hotbar and text", "Nothing"));
        mod("keysearch", "Keybind Search", "item/written_book", "Adds a search button to Minecraft's key settings.", "123").with(Opt.go("Search now", "Open", () -> Page.open(new KeysPage(mc().gui.screen()))), Opt.pick("keysearch", "Mark keys used twice", 0, "Yes", "No"));
        mod("beams", "Loot Beams", "item/end_crystal", "A line of light over dropped items, in the color of how rare they are.", "").with(Opt.pick("beams", "Height", 1, "Short", "Normal", "Tall"), Opt.pick("beams", "For", 0, "All items", "Rare items"));
        lines("mobs", "Mob Overlay", "item/zombie_spawn_egg", "Lists the animals and monsters near you that you can see. Some servers don't allow this.", "", More::mobs).with(Opt.pick("mobs", "Distance", 1, "8 blocks", "16 blocks", "32 blocks"), Opt.pick("mobs", "Show", 0, "All", "Only monsters"));
        box("mousestrokes", "Mousestrokes", "item/rabbit_foot", "Shows how you move your mouse.", "", More::mouse).with(Opt.pick("mousestrokes", "Color", 5, Draw.COLOR_NAMES));
        mod("nametags", "Nametags", "item/name_tag", "Changes which names show over players.", "").with(Opt.pick("nametags", "Your name", 0, "Show from behind", "Hide"), Opt.pick("nametags", "Other players", 0, "Show", "Hide"));
        mod("nick", "Nick Hider", "block/carved_pumpkin", "Hides your name on your own screen, for videos and photos. Others still see it.", "").with(Opt.pick("nick", "Name", 0, "You", "Player", "Hidden"));
        lines("packdisplay", "Pack Display", "item/glass_bottle", "Lists the resource packs you use.", "", More::packs);
        lines("iteminfo", "Item Info", "item/diamond_sword", "Shows the name, strength and enchantments of the item in your hand.", "", More::held).with(Opt.pick("iteminfo", "Enchantments", 0, "Show", "Hide"));
        mod("itemphysics", "Item Physic", "item/diamond", "Dropped items lie on the ground instead of floating.", "").with(Opt.pick("itemphysics", "Size", 0, "Normal", "Bigger"));
        line("jumpreset", "Jump Reset", "item/rabbit_hide", "Tells you how quickly you jumped after getting hit.", "", () -> More.jump);
        box("keystrokes", "Keystrokes", "block/lever", "Shows the keys you press.", "2", More::keys).with(Opt.pick("keystrokes", "Color", 0, Draw.COLOR_NAMES), Opt.pick("keystrokes", "Mouse buttons", 0, "Show", "Hide"), Opt.pick("keystrokes", "Space bar", 0, "Show", "Hide"));
        mod("light", "Light Level Overlay", "block/torch", "Shows how bright the ground is. Monsters can appear where it says 0.", "").with(Opt.pick("light", "Show", 0, "Numbers", "Only dark spots"), Opt.pick("light", "Distance", 1, "Near", "Normal", "Far"));
        mod("waypoints", "Waypoints", "item/ender_eye", "Mark places and see where they are.", "13").with(More.WAY_KEY, Opt.go("Your places", "Open", () -> Page.open(new Ways(mc().gui.screen()))), Opt.pick("waypoints", "Color", 5, Draw.COLOR_NAMES), Opt.pick("waypoints", "Beam", 0, "Show", "Hide"));
    }
    private static void tally(String id, String name, String icon, String text, String on, Supplier<List<Item>> what) { box(id, name, icon, text, on, m -> More.count(m, what.get())).with(Opt.pick(id, "Color", 0, Draw.COLOR_NAMES), Opt.pick(id, "Background", 0, "On", "Off")); }
    private static void scale(int n) { o().guiScale().set(n); o().save(); mc().resizeGui(); }
    private static final class IconLink { static boolean on() { return spaceclient.icon.Icon.on(); } static void set(boolean b) { spaceclient.icon.Icon.option().set(b); } }

    private static final EquipmentSlot[] WORN = {EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET, EquipmentSlot.MAINHAND, EquipmentSlot.OFFHAND};
    private static Mod.Box armor(Mod m) {
        List<ItemStack> l = new ArrayList<>(); for (EquipmentSlot s : WORN) { ItemStack i = mc().player.getItemBySlot(s); if (!i.isEmpty()) l.add(i); }
        if (l.isEmpty()) return null; int w = 20; for (ItemStack i : l) if (i.isDamageableItem()) w = Math.max(w, 24 + Draw.width(String.valueOf(i.getMaxDamage())));
        int full = w, h = l.size() * 17 + 2; boolean bg = m.opt("Background") == 0;
        return new Mod.Box(full, h, g -> {
            if (bg) Draw.round(g, 0, 0, full, h, Draw.TILE); int y = 1;
            for (ItemStack i : l) { g.item(i, 2, y); g.itemDecorations(mc().font, i, 2, y); if (i.isDamageableItem()) Draw.text(g, String.valueOf(i.getMaxDamage() - i.getDamageValue()), 21, y + 4, m.color()); y += 17; }
        });
    }
    private static Mod.Box inventory(Mod m) {
        return new Mod.Box(166, 58, g -> {
            Draw.round(g, 0, 0, 166, 58, Draw.TILE);
            for (int i = 0; i < 27; i++) { ItemStack s = mc().player.getInventory().getItem(9 + i); int x = 3 + i % 9 * 18, y = 3 + i / 9 * 18; if (!s.isEmpty()) { g.item(s, x, y); g.itemDecorations(mc().font, s, x, y); } }
        });
    }

    // ---- the game screen
    record Placed(Mod m, Mod.Box box, int x, int y, int w, int h) { }
    /** Things nobody moved stand under each other at the top left. Moved ones keep their place on every window size. */
    static List<Placed> layout(int sw, int sh, boolean sample) {
        List<Placed> out = new ArrayList<>(); int x = 4, y = 4, wide = 0; if (mc().player == null || mc().level == null) return out;
        for (Mod m : ALL) {
            if (m.hud == null || !m.on()) continue;
            Mod.Box b = m.hud.apply(m); if (b == null && sample) b = Draw.lines(m, List.of(m.name)); if (b == null) continue;
            int w = Math.round(b.w() * m.scale()), h = Math.round(b.h() * m.scale()), px, py; String at = Conf.get(m.id + ".at");
            if (at != null && at.matches("\\d{1,5},\\d{1,5}")) { String[] p = at.split(","); px = Math.round((sw - w) * Math.min(10000, Conf.num(p[0], 0)) / 10000f); py = Math.round((sh - h) * Math.min(10000, Conf.num(p[1], 0)) / 10000f); }
            else if (m.id.equals("logo")) { int c = m.opt("Corner"); px = c == 1 ? 4 : sw - w - 4; py = c == 2 ? 4 : sh - h - 4; }
            else { if (y + h > sh - (sh > 220 ? 92 : 50) && y > 4) { x += wide + 4; y = 4; wide = 0; } px = x; py = y; y += h + 2; wide = Math.max(wide, w); }
            out.add(new Placed(m, b, px, py, w, h));
        }
        return out;
    }
    static void draw(GuiGraphicsExtractor g, Placed p) { g.pose().pushMatrix(); g.pose().translate(p.x(), p.y()); g.pose().scale(p.m().scale(), p.m().scale()); p.box().draw().accept(g); g.pose().popMatrix(); }
    /** What stands on the screen is worked out twenty times a second, as often as the game itself changes, and not again for every picture. */
    private static List<Placed> kept = List.of(); private static long keptAt; private static int keptW, keptH, keptRev; private static Object keptIn;
    public static void hud(GuiGraphicsExtractor g) {
        Minecraft mc = mc(); if (mc.player == null || mc.level == null || mc.gui.hud.isHidden() || mc.gui.screen() instanceof Page || More.clean() || mc.debugEntries.isOverlayVisible()) return;
        int w = g.guiWidth(), h = g.guiHeight(); long t = System.nanoTime();
        if (t - keptAt > 50_000_000L || t < keptAt || w != keptW || h != keptH || keptRev != Conf.rev || keptIn != mc.level) { kept = layout(w, h, false); keptAt = t; keptW = w; keptH = h; keptRev = Conf.rev; keptIn = mc.level; }
        for (Placed p : kept) draw(g, p);
        if (on("hit") && System.currentTimeMillis() - Live.lastHit < 200) {
            int c = get("hit").color(), x = g.guiWidth() / 2, y = g.guiHeight() / 2;
            for (int i = 4; i < 7; i++) for (int a = -1; a < 2; a += 2) for (int b = -1; b < 2; b += 2) g.fill(x + a * i, y + b * i, x + a * i + 1, y + b * i + 1, c);
        }
    }
    /** Draws the player's own crosshair, and says whether it did. */
    public static boolean crosshair(GuiGraphicsExtractor g) {
        Minecraft mc = mc(); if (!on("crosshair") || mc.player == null || mc.player.isSpectator() || !mc.options.getCameraType().isFirstPerson()) return false;
        Mod m = get("crosshair"); int c = m.color(), len = new int[]{2, 3, 4, 5, 6, 8}[m.opt("Length")], gap = m.opt("Gap"), s = m.opt("Shape"), x = g.guiWidth() / 2, y = g.guiHeight() / 2;
        if (s != 1) { g.fill(x - gap - len, y, x - gap, y + 1, c); g.fill(x + 1 + gap, y, x + 1 + gap + len, y + 1, c); g.fill(x, y + 1 + gap, x + 1, y + 1 + gap + len, c); if (s != 3) g.fill(x, y - gap - len, x + 1, y - gap, c); }
        if (s == 1 || s == 2) g.fill(x, y, x + 1, y + 1, c);
        return true;
    }
}
