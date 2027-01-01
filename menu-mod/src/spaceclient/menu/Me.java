package spaceclient.menu;

import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.model.Model;
import net.minecraft.client.model.geom.*;
import net.minecraft.client.renderer.rendertype.RenderTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.util.Unit;
import net.minecraft.world.entity.player.*;

/** Your character on the start screen. It moves, does an emote, and looks at the mouse. Drag to turn it, click to change it. */
public class Me extends AbstractWidget {
    /** Made from the app's emotes: name; length; loop; then per part and turn (0 pitch, 1 yaw, 2 roll) the angle at each tick. */
    private static final String[] DATA = {
        "Wave;40;0;right_arm0 0:0 8:0 32:0 40:0;right_arm1 0:0 40:0;right_arm2 0:0 8:150 14:120 20:160 26:120 32:150 40:0",
        "Salute;40;0;right_arm0 0:0 8:-125 32:-125 40:0;right_arm1 0:0 8:-35 32:-35 40:0;right_arm2 0:0 8:0 32:0 40:0;head0 0:0 8:-5 32:-5 40:0;head1 0:0 40:0;head2 0:0 40:0",
        "Point;36;0;right_arm0 0:0 7:-90 12:-80 16:-92 29:-90 36:0;right_arm1 0:0 7:0 29:0 36:0;right_arm2 0:0 36:0",
        "Shrug;34;0;right_arm0 0:0 9:-35 24:-35 34:0;right_arm1 0:0 34:0;right_arm2 0:0 9:48 24:48 34:0;left_arm0 0:0 9:-35 24:-35 34:0;left_arm1 0:0 34:0;left_arm2 0:0 9:-48 24:-48 34:0;head0 0:0 34:0;head1 0:0 34:0;head2 0:0 9:14 24:14 34:0",
        "Clap;12;1;right_arm0 0:-75 6:-75 12:-75;right_arm1 0:-12 6:-42 12:-12;left_arm0 0:-75 6:-75 12:-75;left_arm1 0:12 6:42 12:12",
        "Cheer;16;1;right_arm2 0:165 8:125 16:165;left_arm2 0:-165 8:-125 16:-165;head0 0:-12 8:4 16:-12",
        "Facepalm;50;0;right_arm0 0:0 9:-130 16:-130 24:-130 42:-130 50:0;right_arm1 0:0 9:-32 16:-32 24:-32 42:-32 50:0;right_arm2 0:0 50:0;head0 0:0 9:28 16:28 24:28 42:28 50:0;head1 0:0 16:-12 24:12 42:0 50:0;head2 0:0 50:0",
        "March;20;1;right_arm0 0:-50 10:40 20:-50;left_arm0 0:40 10:-50 20:40;right_leg0 0:20 10:-60 20:20;left_leg0 0:-60 10:20 20:-60",
        "Robot;40;1;right_arm0 0:-90 6:-90 10:0 20:0 30:-90 40:-90;left_arm0 0:0 6:0 10:-90 20:-90 30:-90 40:0;head1 0:0 6:35 10:35 20:-35 30:-35 40:0",
        "Disco;24;1;right_arm2 0:150 12:20 24:150;right_arm0 0:0 12:-20 24:0;left_arm2 0:-20 12:-150 24:-20;left_arm0 0:-20 12:0 24:-20;right_leg2 0:0 12:14 24:0;left_leg2 0:-14 12:0 24:-14;head2 0:8 12:-8 24:8"};
    static final List<String> EMOTES = new ArrayList<>(List.of("None")), MOVES = List.of("Still", "Breathe", "Walk", "Run", "Jump", "Float", "Spin");
    private record Track(String part, int axis, int[] at, float[] deg) {
        float get(float t) { for (int i = 1; i < at.length; i++) if (t <= at[i]) { float f = (t - at[i - 1]) / Math.max(1, at[i] - at[i - 1]); f = (1 - (float) Math.cos(f * Math.PI)) / 2; return deg[i - 1] + (deg[i] - deg[i - 1]) * Math.clamp(f, 0, 1); } return deg[deg.length - 1]; }
    }
    private record Emote(int len, boolean loop, List<Track> tracks) { }
    private static final List<Emote> LIST = new ArrayList<>();
    static {
        for (String s : DATA) { String[] p = s.split(";"); List<Track> l = new ArrayList<>(); for (int i = 3; i < p.length; i++) { String[] k = p[i].split(" "); int[] at = new int[k.length - 1]; float[] d = new float[at.length]; for (int j = 0; j < at.length; j++) { String[] v = k[j + 1].split(":"); at[j] = Integer.parseInt(v[0]); d[j] = Float.parseFloat(v[1]); } l.add(new Track(k[0].substring(0, k[0].length() - 1), k[0].charAt(k[0].length() - 1) - '0', at, d)); } EMOTES.add(p[0]); LIST.add(new Emote(Integer.parseInt(p[1]), p[2].equals("1"), l)); }
    }
    public static int emote() { return Math.clamp(Conf.num(Conf.shared("me.emote", ""), 1), 0, EMOTES.size() - 1); }
    public static int move() { return Math.clamp(Conf.num(Conf.shared("me.move", ""), 1), 0, MOVES.size() - 1); }
    /** 0 in the middle, 1 left, 2 right. The Home style has no middle, so there it means right. */
    public static int side() { return Math.clamp(Conf.num(Conf.shared("me.side", ""), 0), 0, 2); }

    private static final long START = System.currentTimeMillis();
    private final class Body extends Model.Simple {
        private final Map<String, ModelPart> parts = new HashMap<>();
        Body(ModelPart root) { super(root, RenderTypes::entityTranslucent); for (String k : new String[]{"head", "body", "right_arm", "left_arm", "right_leg", "left_leg"}) parts.put(k, root.getChild(k)); }
        @Override public void setupAnim(Unit u) { super.setupAnim(u); pose(this); }
    }
    private Body body; private final Body wide, slim; private final Runnable press; private float turnX = -5, turnY = 25, lookX, lookY; private boolean dragged; private final float room;
    /** Stands still and faces you, for trying things on. */
    boolean calm;
    /** The box is wider than the figure, so raised arms fit. */
    public Me(int cx, int bottom, int tall, Runnable press) {
        super(cx - tall / 2, bottom - tall * 4 / 3, tall, tall * 4 / 3, Component.literal(Page.say("character"))); this.press = press; room = tall; var m = Minecraft.getInstance().getEntityModels(); wide = new Body(m.bakeLayer(ModelLayers.PLAYER)); slim = new Body(m.bakeLayer(ModelLayers.PLAYER_SLIM));
    }
    private void pose(Body b) {
        float t = (System.currentTimeMillis() - START) / 50f, s; ModelPart root = b.root(), ra = b.parts.get("right_arm"), la = b.parts.get("left_arm"), rl = b.parts.get("right_leg"), ll = b.parts.get("left_leg"), head = b.parts.get("head"); int mv = calm ? 1 : move(); root.y = root.yRot = root.zRot = 0;
        head.yRot = lookX; head.xRot = lookY; if (mv > 0) { s = (float) Math.sin(t * .09f); ra.zRot += .06f + s * .04f; la.zRot -= .06f + s * .04f; }
        switch (mv) {
            case 2, 3 -> { float v = mv == 2 ? .35f : .62f, k = mv == 2 ? .7f : 1.15f; s = (float) Math.sin(t * v) * k; ra.xRot = s; la.xRot = -s; rl.xRot = -s; ll.xRot = s; root.y -= Math.abs((float) Math.cos(t * v)) * (mv == 2 ? .6f : 1.6f); }
            case 4 -> { float p = t % 26, h = p < 14 ? (float) Math.sin(p / 14 * Math.PI) : 0; root.y -= h * 5; ra.zRot += h * 1.1f; la.zRot -= h * 1.1f; rl.xRot = -h * .35f; ll.xRot = h * .35f; }
            case 5 -> { root.y -= 1.5f + (float) Math.sin(t * .08f) * 1.8f; ra.zRot += .35f; la.zRot -= .35f; rl.xRot = .15f + (float) Math.sin(t * .08f) * .12f; ll.xRot = -.1f; root.zRot = (float) Math.sin(t * .05f) * .06f; }
            case 6 -> root.yRot += t * .09f;
            default -> { }
        }
        int e = calm ? 0 : emote(); if (e == 0) return; Emote m = LIST.get(e - 1); float at = m.loop ? t % m.len : t % (m.len + 50); if (at > m.len) return;
        for (Track k : m.tracks) { ModelPart p = b.parts.get(k.part); if (p == null) continue; float r = (float) Math.toRadians(k.get(at)); if (k.axis == 0) p.xRot = r; else if (k.axis == 1) p.yRot = r; else p.zRot = r; }
    }
    @Override protected void extractWidgetRenderState(GuiGraphicsExtractor g/*P*/) {
        int x = /*X*/, y = /*Y*/; float to = Math.clamp((x - getX() - width / 2f) / 160f, -.7f, .7f) - (float) Math.toRadians(turnY) * .35f, up = Math.clamp((y - getY() - height / 3f) / 220f, -.4f, .4f); lookX += (to - lookX) * .12f; lookY += (up - lookY) * .12f;
        PlayerSkin s = Home.skin().get(); body = s.model() == PlayerModelType.SLIM ? slim : wide; boolean front = Math.cos(Math.toRadians(turnY)) > 0; List<Looks.Look> on = Looks.worn(true);
        for (Looks.Look l : on) if (l.kind().equals("back") == front) look(g, l); g.skin(body, s.body().texturePath(), .97f * room / 2.125f, turnX, turnY, -1.0625f, getX(), getY(), getRight(), getBottom()); for (Looks.Look l : on) if (l.kind().equals("back") != front) look(g, l);
    }
    /** A look stands and moves with the figure. Things on the back are drawn first when it faces you. */
    private void look(GuiGraphicsExtractor g, Looks.Look l) {
        Looks.Worn w = Looks.model(l, true); w.stand = () -> { Body b = body; b.setupAnim(Unit.INSTANCE); ModelPart r = b.root(), a = w.root(), h = b.parts.get(l.head() ? "head" : "body"); a.y = r.y; a.yRot = r.yRot; a.zRot = r.zRot; w.anchor.xRot = h.xRot; w.anchor.yRot = h.yRot; w.anchor.zRot = h.zRot; };
        g.skin(w, Looks.texture(l), .97f * room / 2.125f, turnX, turnY, -1.0625f, getX(), getY(), getRight(), getBottom());
    }
    @Override protected void onDrag(MouseButtonEvent e, double dx, double dy) { dragged = true; turnX = Math.clamp(turnX - (float) dy * 2.5f, -50, 50); turnY += (float) dx * 2.5f; }
    @Override public void onClick(MouseButtonEvent e, boolean twice) { dragged = false; }
    @Override public void onRelease(MouseButtonEvent e) { if (!dragged && press != null) press.run(); }
    @Override public void playDownSound(net.minecraft.client.sounds.SoundManager m) { }
    @Override protected void updateWidgetNarration(NarrationElementOutput o) { defaultButtonNarrationText(o); }
}