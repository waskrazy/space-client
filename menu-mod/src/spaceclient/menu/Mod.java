package spaceclient.menu;

import java.util.*;
import java.util.function.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;

public final class Mod {
    /** Something drawn on the game screen: its size, and how to draw it at 0,0. */
    public record Box(int w, int h, Consumer<GuiGraphicsExtractor> draw) { }
    public final String id, name, icon, text;
    final boolean[] def; final BooleanSupplier get; final Consumer<Boolean> set;
    public final List<Opt> opts = new ArrayList<>();
    Function<Mod, Box> hud;
    /** Every mod can be turned on and off with a key. */
    final Opt toggle;
    Mod(String id, String name, String icon, String text, String on, BooleanSupplier get, Consumer<Boolean> set) {
        this.id = id; this.name = name; this.icon = icon; this.text = text; this.get = get; this.set = set;
        toggle = Opt.key("mod." + id, "On and off key", 0, null); def = new boolean[]{on.contains("1"), on.contains("2"), on.contains("3")};
    }
    private boolean was; private int seen = -1;
    public boolean on() { if (get != null) return get.getAsBoolean(); if (seen != Conf.rev) { String v = Conf.get(id); was = v == null ? def[Conf.profile()] : v.equals("on"); seen = Conf.rev; } return was; }
    public void on(boolean b) { if (set != null) set.accept(b); else Conf.set(id, b ? "on" : "off"); }
    public boolean liked() { return Conf.shared("like." + id, "").equals("yes"); }
    public void like(boolean b) { Conf.share("like." + id, b ? "yes" : "no"); }
    Mod with(Opt... o) { opts.addAll(List.of(o)); return this; }
    public int opt(String label) { for (Opt o : opts) if (o.label().equals(label)) return o.get().getAsInt(); return 0; }
    public int color() { return Draw.COLORS[opt("Color")]; }
    public float scale() { return new float[]{0.75f, 1, 1.25f, 1.5f, 2}[opt("Size")]; }
}
