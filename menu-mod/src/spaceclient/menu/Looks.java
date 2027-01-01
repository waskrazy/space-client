package spaceclient.menu;

import com.google.gson.*;
import com.mojang.blaze3d.vertex.PoseStack;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.Model;
import net.minecraft.client.model.geom.*;
import net.minecraft.client.model.geom.builders.*;
import net.minecraft.client.model.player.PlayerModel;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.entity.state.AvatarRenderState;
import net.minecraft.client.renderer.rendertype.RenderTypes;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.Identifier;
import net.minecraft.util.Unit;

/** Hats, wings and other things your character wears. Only you see them. The list comes from the app's looks.js. */
public final class Looks {
    public static final String[] KINDS = {"hat", "face", "back", "aura", "pet"};
    public record Look(String id, String name, String kind, int price, String move, boolean head, JsonArray groups) { }
    public static final List<Look> ALL = new ArrayList<>(), EMOTES = new ArrayList<>();
    private static final Map<String, Look> BY = new HashMap<>(); private static final Map<String, Identifier> TEX = new HashMap<>(); private static final Map<String, Worn> MADE = new HashMap<>();
    /** What is being tried on in the menu, before buying. */
    static Look trying;
    static {
        try (Reader r = new InputStreamReader(Objects.requireNonNull(Looks.class.getResourceAsStream("/assets/space-client-menu/looks.json")), StandardCharsets.UTF_8)) {
            JsonObject j = JsonParser.parseReader(r).getAsJsonObject();
            for (JsonElement e : j.getAsJsonArray("looks")) { JsonObject o = e.getAsJsonObject(); Look l = new Look(o.get("id").getAsString(), o.get("name").getAsString(), o.get("kind").getAsString(), o.get("price").getAsInt(), o.get("move").getAsString(), o.get("on").getAsString().equals("head"), o.getAsJsonArray("groups")); ALL.add(l); BY.put(l.id, l); }
            for (JsonElement e : j.getAsJsonArray("emotes")) { JsonObject o = e.getAsJsonObject(); EMOTES.add(new Look(o.get("id").getAsString(), o.get("name").getAsString(), "emote", o.get("price").getAsInt(), "", false, null)); }
        } catch (IOException | RuntimeException e) { System.err.println("Space Client: could not read the looks: " + e); }
    }
    private Looks() { }
    static Look get(String id) { return BY.get(id); }
    /** What you wear now. */
    static List<Look> worn(boolean menu) {
        if (!Mods.on("looks") && !menu) return List.of(); List<Look> l = new ArrayList<>();
        for (String k : KINDS) { Look x = menu && trying != null && trying.kind.equals(k) ? trying : BY.get(Purse.wears(k)); if (x != null) l.add(x); } return l;
    }
    static Identifier texture(Look l) {
        return TEX.computeIfAbsent(l.id, k -> {
            BufferedImage b = new BufferedImage(128, 128, BufferedImage.TYPE_INT_ARGB);
            for (JsonElement ge : l.groups) for (JsonElement be : ge.getAsJsonObject().getAsJsonArray("boxes")) { float[] v = nums(be.getAsJsonArray()); int c = 0xFF000000 | (int) v[6], w = (int) Math.ceil(2 * (v[3] + v[5])), h = (int) Math.ceil(v[4] + v[5]);
                for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) b.setRGB((int) v[7] + x, (int) v[8] + y, (x + y) % 2 == 0 ? c : Draw.mix(c, 0xFFFFFFFF, .05f) | 0xFF000000); }
            return Identifier.parse(Pics.put("look/" + l.id, b));
        });
    }
    private static float[] nums(JsonArray a) { float[] f = new float[a.size()]; for (int i = 0; i < f.length; i++) f[i] = a.get(i).getAsFloat(); return f; }

    /** One look as a model. The menu and the world each have their own, because they stand differently. */
    static final class Worn extends Model.Simple {
        final Look look; final ModelPart anchor; private final List<ModelPart> groups = new ArrayList<>(); Runnable stand;
        private Worn(Look l, ModelPart root) { super(root, RenderTypes::entityCutout); look = l; anchor = root.getChild("anchor"); for (int i = 0; i < l.groups.size(); i++) groups.add(anchor.getChild("g" + i)); }
        @Override public void setupAnim(Unit u) {
            super.setupAnim(u); if (stand != null) stand.run(); float t = (System.currentTimeMillis() % 6283185L) / 1000f;
            switch (look.move) {
                case "flap" -> { for (ModelPart p : groups) p.yRot += (p.x < 0 ? -1 : 1) * (float) Math.sin(t * 4) * .3f; }
                case "spin" -> anchor.yRot += t * 1.2f;
                case "bob" -> anchor.y += (float) Math.sin(t * 2.4f) * .8f;
                default -> { }
            }
        }
    }
    static Worn model(Look l, boolean menu) {
        return MADE.computeIfAbsent(l.id + menu, k -> {
            MeshDefinition m = new MeshDefinition(); PartDefinition a = m.getRoot().addOrReplaceChild("anchor", CubeListBuilder.create(), PartPose.ZERO); int n = 0;
            for (JsonElement e : l.groups) {
                JsonObject o = e.getAsJsonObject(); float[] at = nums(o.getAsJsonArray("at")), r = nums(o.getAsJsonArray("rot")); CubeListBuilder c = CubeListBuilder.create();
                for (JsonElement be : o.getAsJsonArray("boxes")) { float[] v = nums(be.getAsJsonArray()); c.texOffs((int) v[7], (int) v[8]).addBox(v[0], v[1], v[2], v[3], v[4], v[5]); }
                a.addOrReplaceChild("g" + n++, c, PartPose.offsetAndRotation(at[0], at[1], at[2], (float) Math.toRadians(r[0]), (float) Math.toRadians(r[1]), (float) Math.toRadians(r[2])));
            }
            return new Worn(l, LayerDefinition.create(m, 128, 128).bakeRoot());
        });
    }
    /** Draws them on your own character in the game. */
    public static final class Layer extends RenderLayer<AvatarRenderState, PlayerModel> {
        public Layer(RenderLayerParent<AvatarRenderState, PlayerModel> p) { super(p); }
        @Override public void submit(PoseStack pose, SubmitNodeCollector out, int light, AvatarRenderState s, float yaw, float pitch) {
            Minecraft mc = Minecraft.getInstance(); if (mc.player == null || s.id != mc.player.getId() || s.isInvisible || s.isSpectator) return;
            for (Look l : worn(false)) {
                pose.pushPose(); (l.head ? getParentModel().head : getParentModel().body).translateAndRotate(pose);
                out.submitModel(model(l, false), Unit.INSTANCE, pose, RenderTypes.entityCutout(texture(l)), light, OverlayTexture.NO_OVERLAY, s.outlineColor); drawn++; pose.popPose();
            }
        }
    }
    /** For the test: how often something was drawn in the world. */
    public static int drawn;
}