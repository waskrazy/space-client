package spaceclient.menu;

import java.awt.image.BufferedImage;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.*;
import net.minecraft.client.multiplayer.*;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.server.network.EventLoopGroupHolder;
import net.minecraft.world.level.storage.LevelSummary;

/** The worlds and servers you played last, for the start screens. */
public final class Recent {
    public static final class Item {
        final String name, sub; final long time; final ServerData server; final LevelSummary world; volatile String pic; volatile BufferedImage made;
        Item(ServerData s, long t) { name = s.name; sub = s.ip; time = t; server = s; world = null; }
        Item(LevelSummary w) { name = w.getLevelName(); sub = Page.say("singleplayer") + " \u00b7 " + w.getGameMode().getShortDisplayName().getString(); time = w.getLastPlayed(); server = null; world = w; }
        String line() { if (server == null) return sub; Integer n = players(); return n == null ? sub : String.format(Locale.ROOT, "%,d", n) + " " + Page.say("online"); }
        Integer players() { return server != null && server.players != null ? server.players.online() : null; }
        /** Its logo, once there is one. Pictures are made on the game's own thread. */
        String logo() { BufferedImage b = made; if (b != null) { made = null; pic = Pics.put((server != null ? "server/" + server.ip : "world/" + world.getLevelId()), b); } return pic; }
        void go(Screen from) {
            Minecraft mc = Minecraft.getInstance();
            if (server != null) ConnectScreen.startConnecting(from, mc, ServerAddress.parseString(server.ip), server, false, null);
            else mc.createWorldOpenFlows().openWorld(world.getLevelId(), () -> Page.open(new TitleScreen()));
        }
    }
    static volatile List<Item> worlds = List.of(), servers = List.of();
    private static ServerStatusPinger pinger; private static long asked;
    private Recent() { }

    public static void joined(ServerData d) { if (d != null) Conf.share("joined." + d.ip.toLowerCase(Locale.ROOT), String.valueOf(System.currentTimeMillis())); }
    private static long joinedAt(String ip) { try { return Long.parseLong(Conf.shared("joined." + ip.toLowerCase(Locale.ROOT), "0")); } catch (NumberFormatException e) { return 0; } }

    static void load() {
        Minecraft mc = Minecraft.getInstance(); if (System.currentTimeMillis() - asked < 3000) return; asked = System.currentTimeMillis(); stop();
        ServerList l = new ServerList(mc); l.load(); List<Item> s = new ArrayList<>(); for (int i = 0; i < l.size(); i++) s.add(new Item(l.get(i), joinedAt(l.get(i).ip))); s.sort(Comparator.comparingLong((Item i) -> -i.time));
        for (Item i : s) i.made = Pics.read(i.server.getIconBytes()); servers = List.copyOf(s);
        try { var src = mc.getLevelSource(); src.loadLevelSummaries(src.findLevelCandidates()).thenAccept(w -> { List<Item> o = new ArrayList<>(); for (LevelSummary x : w) if (x.primaryActionActive()) { Item i = new Item(x); if (o.size() < 12) i.made = Pics.read(x.getIcon()); o.add(i); } o.sort(Comparator.comparingLong((Item i) -> -i.time)); worlds = List.copyOf(o); }); } catch (Exception e) { worlds = List.of(); }
        ServerStatusPinger p = pinger = new ServerStatusPinger(); // the same question the Multiplayer screen asks: how many players, and which logo
        for (Item i : s.subList(0, Math.min(4, s.size()))) CompletableFuture.runAsync(() -> { try { p.pingServer(i.server, () -> i.made = Pics.read(i.server.getIconBytes()), () -> { }, EventLoopGroupHolder.remote(mc.options.useNativeTransport())); } catch (Exception e) { /* offline */ } }, Work.POOL);
    }
    static void tick() { if (pinger != null) pinger.tick(); }
    static void stop() { if (pinger != null) { pinger.removeAll(); pinger = null; } }
    /** The last server, then the last worlds, newest first. */
    static List<Item> quick(int n) {
        List<Item> l = new ArrayList<>(); if (!servers.isEmpty()) l.add(servers.get(0)); for (Item w : worlds) if (l.size() < n) l.add(w); for (int i = 1; i < servers.size() && l.size() < n; i++) l.add(servers.get(i)); return l;
    }
    private static ServerData nowData; private static Item now; private static byte[] nowIcon;
    /** The server you are on or join now. Its logo can arrive later than the rest. */
    static Item now(ServerData d) {
        if (d != nowData) { nowData = d; nowIcon = null; now = of(d); if (now == null) now = new Item(d, 0); }
        byte[] b = d.getIconBytes(); if (b != null && b != nowIcon) { nowIcon = b; if (now.pic == null && now.made == null) now.made = Pics.read(b); }
        return now;
    }
    static Item of(ServerData d) { if (d != null) for (Item i : servers) if (i.server.ip.equalsIgnoreCase(d.ip)) return i; return null; }
}
