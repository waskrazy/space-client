package spaceclient.menu;

import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.level.storage.LevelResource;

/** Places the player marked, kept apart for each world or server and dimension, and the page that lists them. */
public final class Ways extends Page {
    record Way(String name, BlockPos at) { }
    private static String was = ""; private static List<Way> list = List.of();
    private EditBox name; private int x0, w, row; private final List<Btn> rows = new ArrayList<>();
    public Ways(Screen back) { super(back, Component.literal("Waypoints")); }

    private static String key() {
        Minecraft mc = Minecraft.getInstance(); if (mc.level == null) return null; var s = mc.getSingleplayerServer(); var d = mc.getCurrentServer();
        String w = s != null ? "world:" + s.getWorldPath(LevelResource.ROOT).toAbsolutePath().normalize().getFileName() : d != null ? "server:" + d.ip.toLowerCase(Locale.ROOT) : "other"; return "ways." + w + "." + mc.level.dimension().identifier();
    }
    static List<Way> here() {
        String k = key(); if (k == null) return List.of(); if (!k.equals(was)) { was = k; List<Way> l = new ArrayList<>(); for (String s : Conf.shared(k, "").split("\n")) { String[] p = s.split(",", 4); if (p.length == 4) l.add(new Way(p[3], new BlockPos(Conf.num(p[0], 0), Conf.num(p[1], 0), Conf.num(p[2], 0)))); } list = List.copyOf(l); } return list;
    }
    private static void save(List<Way> l) { String k = key(); if (k == null) return; StringBuilder b = new StringBuilder(); for (Way w : l) b.append(w.at.getX()).append(',').append(w.at.getY()).append(',').append(w.at.getZ()).append(',').append(w.name.replace('\n', ' ')).append('\n'); Conf.share(k, b.toString()); was = ""; }
    static void add(String n, BlockPos at) { List<Way> l = new ArrayList<>(here()); l.add(new Way(n == null || n.isBlank() ? "Waypoint " + (l.size() + 1) : n.strip(), at)); save(l); }

    @Override public void onClose() { open(back); }
    @Override protected void init() {
        w = Math.min(width - 24, 300); x0 = (width - w) / 2; name = new EditBox(font, x0, 32, w - 86, 18, Component.literal("Name")); name.setMaxLength(32); name.setHint(Component.literal("Name of this place")); addRenderableWidget(name);
        Btn a = new Btn(x0 + w - 80, 32, 80, 18, "Add here", Btn::plain, () -> { add(name.getValue(), minecraft.player.blockPosition()); name.setValue(""); fill(); }); a.active = minecraft.player != null; addRenderableWidget(a);
        addRenderableWidget(new Btn(width / 2 - 60, height - 26, 120, 18, say("done"), Btn::plain, this::onClose)); fill();
    }
    private void fill() {
        for (Btn b : rows) removeWidget(b); rows.clear(); List<Way> l = here(); int n = (height - 90) / 20; row = Math.clamp(row, 0, Math.max(0, l.size() - n));
        for (int i = row; i < Math.min(l.size(), row + n); i++) { Way v = l.get(i); int y = 58 + (i - row) * 20; Btn b = new Btn(x0 + w - 50, y, 50, 18, "Delete", Btn::plain, () -> { List<Way> k = new ArrayList<>(here()); k.remove(v); save(k); fill(); }); rows.add(b); addRenderableWidget(b); }
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.round(g, x0 - 8, 4, w + 16, height - 8, Draw.PANEL); Draw.mid(g, "Waypoints", width / 2, 14, Draw.WHITE); List<Way> l = here(); if (l.isEmpty()) Draw.mid(g, minecraft.player == null ? "Join a world to see its places" : "No places yet", width / 2, 70, Draw.SOFT);
        for (int i = 0; i < rows.size(); i++) { Way v = l.get(row + i); int y = 58 + i * 20; Draw.round(g, x0, y, w - 54, 18, Draw.CARD); String at = v.at.getX() + " / " + v.at.getY() + " / " + v.at.getZ(); Draw.text(g, Draw.fit(v.name, w - 74 - Draw.width(at)), x0 + 6, y + 5, Draw.WHITE); Draw.text(g, at, x0 + w - 60 - Draw.width(at), y + 5, Draw.SOFT); }
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}
