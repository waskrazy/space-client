'use strict';
// Builds the Space Client menu mod with the Java compiler that comes with Minecraft: one jar for 26.3 and one for 26.4, because 26.4 changed how screens are drawn.
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const work = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'menu-build-')), top = path.dirname(__dirname), { makeZip, Zip } = require(path.join(top, 'rocket-launcher', 'src', 'zip.js'));
const dot = path.join(process.env.APPDATA, '.minecraft'), jdk = process.env.JDK_BIN || path.join(process.env.LOCALAPPDATA, 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime', 'java-runtime-epsilon', 'windows-x64', 'java-runtime-epsilon', 'bin');
const VERSION = '1.4.0', id = 'space-client-menu', pkg = 'spaceclient/menu/mixin', walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const GAMES = { 26.3: { mc: '>=26.3 <26.4-', P: ', int mx, int my, float pt', A: ', mx, my, pt', X: 'mx', Y: 'my', D: ', net.minecraft.client.DeltaTracker dt', PAN: ', pt', FOG: '', TEX: 'tm.register(i, new net.minecraft.client.renderer.texture.DynamicTexture(() -> id, n));' }, 26.4: { mc: '>=26.4 <26.5-', P: '', A: '', X: 'g.mouseX()', Y: 'g.mouseY()', D: '', PAN: '', FOG: ', boolean more', TEX: 'tm.registerProvider(i, new net.minecraft.client.renderer.texture.ExternalTextureProvider(net.minecraft.client.renderer.texture.TextureResources.from2dImage(() -> id, n))); n.close();' } };
const G = 'net.minecraft.client.gui.GuiGraphicsExtractor', CI = 'org.spongepowered.asm.mixin.injection.callback.CallbackInfo', CR = CI + 'Returnable', M = 'spaceclient.menu.';
const CS = 'net.minecraft.client.renderer.state.level.CameraRenderState', HAND = 'net.minecraft.client.renderer.state.level.PlayerRenderState a, net.minecraft.client.renderer.state.level.FirstPersonHandsAndItemsRenderState b, float d, float e, net.minecraft.world.InteractionHand h, float i, net.minecraft.world.item.ItemStack j, float k, com.mojang.blaze3d.vertex.PoseStack s, net.minecraft.client.renderer.SubmitNodeCollector n, int l';
const hide = (m, on, st = '', more = '/*D*/') => `  @Inject(method = "${m}", at = @At("HEAD"), cancellable = true, require = 0) private ${st}void spaceclient$${m}(${G} g${more}, ${CI} c) { if (${on}) c.cancel(); }\n`;
const mixins = {
  TitleMix: ['net.minecraft.client.gui.screens.TitleScreen', `public abstract class TitleMix extends net.minecraft.client.gui.screens.Screen {
  @org.spongepowered.asm.mixin.Unique private boolean spaceclient$on;
  private TitleMix() { super(null); }
  @org.spongepowered.asm.mixin.Shadow private net.minecraft.network.chat.Component getMultiplayerDisabledReason() { throw new AssertionError(); }
  @Inject(method = "init", at = @At("TAIL"), require = 0) private void spaceclient$init(${CI} c) {
    spaceclient$on = !minecraft.isDemo() && ${M}Mods.on("title"); if (!spaceclient$on) return; clearWidgets();
    ${M}Home.fill((net.minecraft.client.gui.screens.TitleScreen) (Object) this, getMultiplayerDisabledReason(), this::addRenderableWidget);
  }
  @Inject(method = "extractRenderState", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$draw(${G} g/*P*/, ${CI} c) {
    if (!spaceclient$on) return; if (!${M}Pics.draw(g, width, height)) { extractPanorama(g/*PAN*/); extractBlurredBackground(g); } ${M}Home.shade(g, width, height);
    ${M}Home.draw(g, this); super.extractRenderState(g/*A*/); c.cancel();
  }
}`],
  PauseMix: ['net.minecraft.client.gui.screens.PauseScreen', `public abstract class PauseMix extends net.minecraft.client.gui.screens.Screen {
  @org.spongepowered.asm.mixin.Shadow @org.spongepowered.asm.mixin.Final private boolean showPauseMenu;
  private PauseMix() { super(null); }
  @Inject(method = "init", at = @At("TAIL"), require = 0) private void spaceclient$button(${CI} c) {
    if (!showPauseMenu) return; if (!${M}Anchor.panel(this)) { addRenderableWidget(${M}Pause.button(this)); return; }
    var old = new java.util.ArrayList<>(children()); clearWidgets(); ${M}Pause.fill(this, old, this::addRenderableWidget);
  }
  @Inject(method = "extractBackground", at = @At("TAIL"), require = 0) private void spaceclient$panel(${G} g/*P*/, ${CI} c) { if (showPauseMenu && ${M}Anchor.panel(this)) ${M}Pause.panel(g, this); }
}`],
  WearMix: ['net.minecraft.client.renderer.entity.player.AvatarRenderer', `public abstract class WearMix extends net.minecraft.client.renderer.entity.LivingEntityRenderer<net.minecraft.client.player.AbstractClientPlayer, net.minecraft.client.renderer.entity.state.AvatarRenderState, net.minecraft.client.model.player.PlayerModel> {
  private WearMix() { super(null, null, 0); }
  @Inject(method = "<init>", at = @At("TAIL"), require = 0) private void spaceclient$looks(net.minecraft.client.renderer.entity.EntityRendererProvider.Context x, boolean slim, ${CI} c) { addLayer(new ${M}Looks.Layer(this)); }
}`],
  BootMix: ['net.minecraft.client.gui.screens.LoadingOverlay', `public class BootMix {
  @org.spongepowered.asm.mixin.Shadow private float currentProgress;
  @Inject(method = "lambda$static$0", at = @At("HEAD"), cancellable = true, require = 0) private static void black(${CR}<Integer> c) { if (${M}Boot.on()) c.setReturnValue(0xFF000000); }
  @ModifyArg(method = "extractRenderState", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/gui/GuiGraphicsExtractor;blit"), index = 1, require = 0) private net.minecraft.resources.Identifier logo(net.minecraft.resources.Identifier was) { return ${M}Boot.logo(was); }
  @Inject(method = "extractProgressBar", at = @At("HEAD"), cancellable = true, require = 0) private void bar(${G} g, int a, int b, int d, int e, float alpha, ${CI} c) { if (${M}Boot.draw(g, currentProgress, alpha)) c.cancel(); }
}`],
  FireMix: ['net.minecraft.client.renderer.ScreenEffectRenderer', `public class FireMix {
  @Inject(method = "submitFire", at = @At("HEAD"), require = 0) private static void spaceclient$low(com.mojang.blaze3d.vertex.PoseStack p, net.minecraft.client.renderer.SubmitNodeCollector n, net.minecraft.client.renderer.texture.TextureAtlasSprite t, ${CI} c) { p.pushPose(); if (${M}Mods.on("lowfire")) p.translate(0, -.15f - .1f * ${M}Mods.get("lowfire").opt("Height"), 0); }
  @Inject(method = "submitFire", at = @At("RETURN"), require = 0) private static void spaceclient$after(com.mojang.blaze3d.vertex.PoseStack p, net.minecraft.client.renderer.SubmitNodeCollector n, net.minecraft.client.renderer.texture.TextureAtlasSprite t, ${CI} c) { p.popPose(); }
}`],
  LostMix: ['net.minecraft.client.gui.screens.DisconnectedScreen', `public abstract class LostMix extends net.minecraft.client.gui.screens.Screen {
  private LostMix() { super(null); }
  @Inject(method = "init", at = @At("TAIL"), require = 0) private void spaceclient$again(${CI} c) { if (${M}Pause.canReconnect()) addRenderableWidget(${M}Pause.reconnect(this)); }
}`],
  PhotoMix: ['net.minecraft.client.renderer.GameRenderer', `public abstract class PhotoMix {
  @Inject(method = "render", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/renderer/GameRenderer;tryTakeScreenshotIfNeeded()V"), require = 0) private void spaceclient$photo(${CI} c) { ${M}Pics.frame(); }
  @Inject(method = "render", at = @At("HEAD"), require = 0) private void spaceclient$pulse(${CI} c) { ${M}FpsPage.pulse(); ${M}Time.pulse(); }
}`],
  ConnectMix: ['net.minecraft.client.gui.screens.ConnectScreen', `public abstract class ConnectMix extends net.minecraft.client.gui.screens.Screen {
  private ConnectMix() { super(null); }
  @org.spongepowered.asm.mixin.Shadow private net.minecraft.network.chat.Component status;
  @Inject(method = "init", at = @At("TAIL"), require = 0) private void spaceclient$place(${CI} c) { if (${M}Joining.on()) ${M}Joining.place(this); }
  @Inject(method = "extractRenderState", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$draw(${G} g/*P*/, ${CI} c) { if (!${M}Joining.on()) return; ${M}Joining.draw(g, this, status, ${M}Joining.stepOf(status)); super.extractRenderState(g/*A*/); c.cancel(); }
  @Inject(method = "startConnecting", at = @At("HEAD"), require = 0) private static void spaceclient$remember(net.minecraft.client.gui.screens.Screen s, net.minecraft.client.Minecraft m, net.minecraft.client.multiplayer.resolver.ServerAddress a, net.minecraft.client.multiplayer.ServerData d, boolean q, net.minecraft.client.multiplayer.TransferState t, ${CI} c) { ${M}Live.server = d; ${M}Live.address = a; ${M}Joining.start(); ${M}Recent.joined(d); }
}`],
  LoadMix: ['net.minecraft.client.gui.screens.LevelLoadingScreen', `public abstract class LoadMix extends net.minecraft.client.gui.screens.Screen {
  private LoadMix() { super(null); }
  @org.spongepowered.asm.mixin.Shadow private net.minecraft.client.gui.screens.LevelLoadingScreen.Reason reason;
  @Inject(method = "extractRenderState", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$draw(${G} g/*P*/, ${CI} c) { if (reason != net.minecraft.client.gui.screens.LevelLoadingScreen.Reason.OTHER || !${M}Joining.on()) return; ${M}Joining.draw(g, this, net.minecraft.network.chat.Component.translatable("multiplayer.downloadingTerrain"), .95f); c.cancel(); }
}`],
  HudMix: ['net.minecraft.client.gui.Hud', `public class HudMix {
  @Inject(method = "extractRenderState", at = @At("TAIL"), require = 0) private void spaceclient$hud(${G} g/*D*/, ${CI} c) { ${M}Mods.hud(g); }
  @Inject(method = "extractRenderState", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$clean(${G} g/*D*/, ${CI} c) { if (${M}More.clean()) c.cancel(); }
  @Inject(method = "extractTitle", at = @At("HEAD"), require = 0) private void spaceclient$small(${G} g/*D*/, ${CI} c) { ${M}More.title(g); }
  @Inject(method = "extractTitle", at = @At("RETURN"), require = 0) private void spaceclient$back(${G} g/*D*/, ${CI} c) { g.pose().popMatrix(); }
${hide('extractBossOverlay', `!${M}Mods.on("bossbar")`)}${hide('extractScoreboardSidebar', `!${M}Mods.on("scoreboard")`)}${hide('extractCrosshair', `${M}Mods.crosshair(g)`)}${hide('extractHotbarAndDecorations', `${M}Live.quiet()`)}${hide('extractArmor', `!${M}Mods.on("armorbar")`, 'static ', ', net.minecraft.world.entity.player.Player p, int a, int b, int d, int e')}}`],
  TickMix: ['net.minecraft.client.Minecraft', `public class TickMix {
  @Inject(method = "tick", at = @At("TAIL"), require = 0) private void spaceclient$tick(${CI} c) { ${M}Live.tick((net.minecraft.client.Minecraft) (Object) this); }
}`],
  ClickMix: ['net.minecraft.client.MouseHandler', `public class ClickMix {
  @Inject(method = "onButton", at = @At("HEAD"), require = 0) private void spaceclient$click(long w, net.minecraft.client.input.MouseButtonInfo b, int action, ${CI} c) { if (action == com.mojang.blaze3d.platform.InputConstants.PRESS) ${M}Live.click(b.button()); }
}`],
  HitMix: ['net.minecraft.client.multiplayer.MultiPlayerGameMode', `public class HitMix {
  @Inject(method = "attack", at = @At("HEAD"), require = 0) private void spaceclient$hit(net.minecraft.world.entity.player.Player p, net.minecraft.world.entity.Entity e, ${CI} c) { ${M}Live.hit(e); }
}`],
  FogMix: ['net.minecraft.client.renderer.fog.FogRenderer', `public class FogMix {
  @Inject(method = "setupFog", at = @At("RETURN"), require = 0) private void spaceclient$fog(net.minecraft.client.Camera a, int b, net.minecraft.client.DeltaTracker d, float e, net.minecraft.client.multiplayer.ClientLevel l/*FOG*/, ${CR}<net.minecraft.client.renderer.fog.FogData> c) { var f = c.getReturnValue(); if (f != null && ${M}Mods.on("fog")) { f.renderDistanceStart = 1e6f; f.renderDistanceEnd = 2e6f; } }
}`],
  PingMix: ['net.minecraft.client.gui.components.PlayerTabOverlay', `public class PingMix {
  @Inject(method = "extractPingIcon", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$ping(${G} g, int w, int x, int y, net.minecraft.client.multiplayer.PlayerInfo i, ${CI} c) { if (${M}Mods.on("tablist")) { ${M}Pause.ping(g, x + w, y, i.getLatency()); c.cancel(); } }
}`],
  ChatMix: ['net.minecraft.client.gui.components.ChatComponent', `public class ChatMix {
  @ModifyVariable(method = "addMessage", at = @At("HEAD"), argsOnly = true, require = 0) private net.minecraft.network.chat.Component spaceclient$time(net.minecraft.network.chat.Component t) { ${M}OnlinePage.hear(t); t = ${M}More.nick(t); return ${M}Mods.on("chat") ? ${M}Pause.stamp(t) : t; }
}`],
  ToastMix: ['net.minecraft.client.gui.components.toasts.ToastManager', `public class ToastMix {
  @Inject(method = "addToast", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$quiet(net.minecraft.client.gui.components.toasts.Toast t, ${CI} c) { if (t instanceof net.minecraft.client.gui.components.toasts.AdvancementToast && ${M}Mods.on("advancements") || ${M}More.toast(t)) c.cancel(); }
}`],
  BoxMix: ['net.minecraft.world.item.component.ItemContainerContents', `public class BoxMix {
  @Inject(method = "addToTooltip", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$all(net.minecraft.world.item.Item.TooltipContext a, java.util.function.Consumer<net.minecraft.network.chat.Component> out, net.minecraft.world.item.TooltipFlag f, net.minecraft.core.component.DataComponentGetter d, ${CI} c) { if (net.minecraft.client.Minecraft.getInstance().isSameThread() && ${M}Mods.on("shulker")) { ${M}Pause.inside((net.minecraft.world.item.component.ItemContainerContents) (Object) this, out); c.cancel(); } }
}`],
  DropMix: ['net.minecraft.client.renderer.entity.EntityRenderer', `public class DropMix {
  @Inject(method = "shouldShowName", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$show(net.minecraft.world.entity.Entity e, double far, ${CR}<Boolean> c) { if (${M}Pause.counts(e) && far < 64) c.setReturnValue(true); }
  @Inject(method = "getNameTag", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$left(net.minecraft.world.entity.Entity e, ${CR}<net.minecraft.network.chat.Component> c) { if (${M}Pause.counts(e)) c.setReturnValue(${M}Pause.left(e)); }
}`],
  FarMix: ['net.minecraft.client.renderer.entity.EntityRenderDispatcher', `public class FarMix {
  @Inject(method = "shouldRender", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$far(net.minecraft.world.entity.Entity e, net.minecraft.client.renderer.culling.Frustum f, double x, double y, double z, float p, ${CR}<Boolean> c) { if (${M}Boost.skip(e, x, y, z)) c.setReturnValue(false); }
}`],
  ChestMix: ['net.minecraft.client.renderer.blockentity.BlockEntityRenderDispatcher', `public class ChestMix {
  @Inject(method = "tryExtractRenderState", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$far(net.minecraft.world.level.block.entity.BlockEntity e, float p, net.minecraft.client.renderer.feature.ModelFeatureRenderer.CrumblingOverlay o, boolean b, ${CR}<net.minecraft.client.renderer.blockentity.state.BlockEntityRenderState> c) { if (${M}Boost.on() && !(e instanceof net.minecraft.world.level.block.entity.BeaconBlockEntity) && ${M}Boost.skipBlock(e.getBlockPos())) c.setReturnValue(null); }
}`],
  DustMix: ['net.minecraft.client.particle.ParticleEngine', `public class DustMix {
  @Inject(method = "createParticle", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$far(net.minecraft.core.particles.ParticleOptions o, double x, double y, double z, double a, double b, double d, ${CR}<net.minecraft.client.particle.Particle> c) { if (${M}Boost.skipParticle(x, y, z)) c.setReturnValue(null); }
}`],
  EyeMix: ['net.minecraft.client.Camera', `public class EyeMix {
  @Inject(method = "calculateFov", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$zoom(float p, ${CR}<Float> c) { c.setReturnValue(${M}More.zoom(c.getReturnValue())); }
  @ModifyVariable(method = "setRotation", at = @At("HEAD"), argsOnly = true, ordinal = 0, require = 0) private float spaceclient$yaw(float v) { return ${M}More.yaw(v); }
  @ModifyVariable(method = "setRotation", at = @At("HEAD"), argsOnly = true, ordinal = 1, require = 0) private float spaceclient$pitch(float v) { return ${M}More.pitch(v); }
}`],
  TurnMix: ['net.minecraft.world.entity.Entity', `public class TurnMix {
  @Inject(method = "turn", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$turn(double x, double y, ${CI} c) { if (${M}More.turn((net.minecraft.world.entity.Entity) (Object) this, x, y)) c.cancel(); }
}`],
  RainMix: ['net.minecraft.world.level.Level', `public class RainMix {
  @Inject(method = "getRainLevel", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$rain(float p, ${CR}<Float> c) { if ((Object) this instanceof net.minecraft.client.multiplayer.ClientLevel) c.setReturnValue(${M}More.rain(c.getReturnValue())); }
  @Inject(method = "getThunderLevel", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$thunder(float p, ${CR}<Float> c) { if ((Object) this instanceof net.minecraft.client.multiplayer.ClientLevel) c.setReturnValue(${M}More.thunder(c.getReturnValue())); }
}`],
  ClockMix: ['net.minecraft.client.ClientClockManager.ClientClockInstance', `public class ClockMix {
  @Inject(method = "totalTicks", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$time(${CR}<Long> c) { c.setReturnValue(${M}More.clock(c.getReturnValue())); }
}`],
  NetMix: ['net.minecraft.client.multiplayer.ClientPacketListener', `public class NetMix {
  @Inject(method = "handleSetTime", at = @At("TAIL"), require = 0) private void spaceclient$time(net.minecraft.network.protocol.game.ClientboundSetTimePacket p, ${CI} c) { ${M}More.time(); }
}`],
  TipMix: ['net.minecraft.world.item.ItemStack', `public class TipMix {
  @Inject(method = "getTooltipLines", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$more(net.minecraft.world.item.Item.TooltipContext a, net.minecraft.world.entity.player.Player p, net.minecraft.world.item.TooltipFlag f, ${CR}<java.util.List<net.minecraft.network.chat.Component>> c) { var l = new java.util.ArrayList<>(c.getReturnValue()); ${M}More.tooltip((net.minecraft.world.item.ItemStack) (Object) this, l); c.setReturnValue(l); }
}`],
  SoundMix: ['net.minecraft.client.sounds.SoundEngine', `public class SoundMix {
  @Inject(method = "play", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$mute(net.minecraft.client.resources.sounds.SoundInstance s, ${CR}<net.minecraft.client.sounds.SoundEngine.PlayResult> c) { if (${M}More.mute(s.getIdentifier().getPath())) c.setReturnValue(net.minecraft.client.sounds.SoundEngine.PlayResult.NOT_STARTED); }
}`],
  HandMix: ['net.minecraft.client.renderer.FirstPersonHandsAndItemsRenderer', `public class HandMix {
  @Inject(method = "submitArmWithItem", at = @At("HEAD"), require = 0) private void spaceclient$hand(${HAND}, ${CI} c) { ${M}More.hand(s, h == net.minecraft.world.InteractionHand.MAIN_HAND); }
  @Inject(method = "submitArmWithItem", at = @At("RETURN"), require = 0) private void spaceclient$after(${HAND}, ${CI} c) { s.popPose(); }
}`],
  LieMix: ['net.minecraft.client.renderer.entity.ItemEntityRenderer', `public class LieMix {
  private static final String STATE = "Lnet/minecraft/client/renderer/entity/state/ItemEntityRenderState;";
  @Inject(method = "extractRenderState(Lnet/minecraft/world/entity/item/ItemEntity;" + STATE + "F)V", at = @At("TAIL"), require = 0) private void spaceclient$flat(net.minecraft.world.entity.item.ItemEntity e, net.minecraft.client.renderer.entity.state.ItemEntityRenderState s, float p, ${CI} c) { ${M}More.flat(s); }
  @Inject(method = "submit(" + STATE + "Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;L${CS.replaceAll('.', '/')};)V", at = @At("HEAD"), require = 0) private void spaceclient$lay(net.minecraft.client.renderer.entity.state.ItemEntityRenderState s, com.mojang.blaze3d.vertex.PoseStack p, net.minecraft.client.renderer.SubmitNodeCollector n, ${CS} k, ${CI} c) { ${M}More.lay(s, p); }
  @Inject(method = "submit(" + STATE + "Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;L${CS.replaceAll('.', '/')};)V", at = @At("RETURN"), require = 0) private void spaceclient$up(net.minecraft.client.renderer.entity.state.ItemEntityRenderState s, com.mojang.blaze3d.vertex.PoseStack p, net.minecraft.client.renderer.SubmitNodeCollector n, ${CS} k, ${CI} c) { p.popPose(); }
}`],
  NameMix: ['net.minecraft.client.renderer.entity.player.AvatarRenderer', `public class NameMix {
  @Inject(method = "shouldShowName(Lnet/minecraft/world/entity/Avatar;D)Z", at = @At("HEAD"), cancellable = true, require = 0) private void spaceclient$name(net.minecraft.world.entity.Avatar e, double d, ${CR}<Boolean> c) { Boolean b = ${M}More.named(e); if (b != null) c.setReturnValue(b); }
}`],
  NickMix: ['net.minecraft.client.renderer.entity.EntityRenderer', `public class NickMix {
  @Inject(method = "getNameTag", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$nick(net.minecraft.world.entity.Entity e, ${CR}<net.minecraft.network.chat.Component> c) { if (e instanceof net.minecraft.world.entity.player.Player) c.setReturnValue(${M}More.nick(c.getReturnValue())); }
}`],
  TabMix: ['net.minecraft.client.gui.components.PlayerTabOverlay', `public class TabMix {
  @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true, require = 0) private void spaceclient$nick(net.minecraft.client.multiplayer.PlayerInfo i, ${CR}<net.minecraft.network.chat.Component> c) { c.setReturnValue(${M}More.nick(c.getReturnValue())); }
}`],
  KeysMix: ['net.minecraft.client.gui.screens.options.controls.KeyBindsScreen', `public abstract class KeysMix extends net.minecraft.client.gui.screens.Screen {
  private KeysMix() { super(null); }
  @Inject(method = "addFooter", at = @At("TAIL"), require = 0) private void spaceclient$search(${CI} c) { if (${M}Mods.on("keysearch")) addRenderableWidget(${M}KeysPage.button(this)); }
}`],
  DarkMix: ['net.minecraft.client.gui.screens.Screen', `public class DarkMix {
  @Inject(method = "extractBackground", at = @At("TAIL"), require = 0) private void spaceclient$dark(${G} g/*P*/, ${CI} c) { if (net.minecraft.client.Minecraft.getInstance().level != null && ${M}Mods.on("dark")) g.fill(0, 0, g.guiWidth(), g.guiHeight(), 0x90000000); }
}`],
};
const libsOf = j => JSON.parse(fs.readFileSync(j)).libraries.map(l => l.downloads?.artifact?.path).filter(Boolean).map(p => path.join(dot, 'libraries', p)).filter(p => fs.existsSync(p));
const fabric = walk(path.join(dot, 'libraries', 'net', 'fabricmc')).filter(f => /[\\/](sponge-mixin|fabric-loader)-[^\\/]*\.jar$/.test(f)).sort().reverse(), iconJar = path.join(top, 'rocket-launcher', 'mods', 'space-client-icon.jar');

// ---- the logo: SPACE CLIENT in big shaded letters, 384 by 64
const FONT = { S: '01110 11011 11000 01110 00011 11011 01110', P: '11110 11011 11011 11110 11000 11000 11000', A: '01110 11011 11011 11111 11011 11011 11011', C: '01110 11011 11000 11000 11000 11011 01110', E: '11111 11000 11000 11110 11000 11000 11111', L: '11000 11000 11000 11000 11000 11000 11111', I: '1111 0110 0110 0110 0110 0110 1111', N: '11011 11011 11111 11111 11111 11011 11011', T: '111111 001100 001100 001100 001100 001100 001100' };
const LW = 384, LH = 64, px = Buffer.alloc(LW * LH * 4), put = (x, y, c, a = 255) => { if (x >= 0 && y >= 0 && x < LW && y < LH) { const o = (y * LW + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = a; } };
const word = 'SPACE CLIENT', S = 5, wide = c => c === ' ' ? 4 : FONT[c].split(' ')[0].length, len = [...word].reduce((n, c) => n + (wide(c) + 1) * S, -S), x0 = Math.round((LW - len) / 2), y0 = 13, lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
for (const layer of ['edge', 'side', 'face']) { let x = x0; for (const ch of word) { if (ch !== ' ') FONT[ch].split(' ').forEach((r, ry) => [...r].forEach((b, rx) => { if (b !== '1') return; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const X = x + rx * S + i, Y = y0 + ry * S + j;
  if (layer === 'edge') for (let a = -2; a <= 2; a++) for (let c = -2; c <= 6; c++) put(X + a, Y + c, [12, 14, 36]); else if (layer === 'side') for (let c = 1; c <= 4; c++) put(X, Y + c, [70, 52, 168]); else put(X, Y, Y < y0 + 2 ? [255, 255, 255] : lerp([240, 244, 255], [134, 158, 255], (Y - y0) / (7 * S))); } })); x += (wide(ch) + 1) * S; } }
for (const [x, y, r] of [[8, 10, 2], [372, 14, 3], [196, 6, 2], [30, 55, 1], [350, 57, 2], [120, 4, 1], [270, 5, 1]]) for (let k = -r; k <= r; k++) { put(x + k, y, [255, 240, 190]); put(x, y + k, [255, 240, 190]); }
const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), e = Buffer.alloc(4); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
const head = Buffer.alloc(13); head.writeUInt32BE(LW); head.writeUInt32BE(LH, 4); head[8] = 8; head[9] = 6; const rows = []; for (let y = 0; y < LH; y++) rows.push(Buffer.from([0]), px.subarray(y * LW * 4, (y + 1) * LW * 4));
const png = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);

/** For the startup screen: the rocket and the name in white, one pixel each. Boot.java makes it big. */
const ROCKET = ['................', '.......rr.......', '......rrrr......', '......wwwg......', '.....wwwwgg.....', '.....wkkkkg.....', '.....wkbbkg.....', '.....wkbbkg.....', '.....wkkkkg.....', '....rwwwwggr....', '...rrwwwwggrr...', '...rrrrrrrrrr...', '...rr.yooy.rr...', '......yooy......', '.......yy.......', '................'], RC = { r: [224, 58, 47], w: [246, 249, 250], g: [198, 213, 220], k: [16, 40, 59], b: [92, 191, 232], y: [255, 181, 46], o: [255, 122, 46] };
const BW = 15 + [...word].reduce((n, c) => n + wide(c) + 1, -1), BH = 14, bp = Buffer.alloc(BW * BH * 4), dot1 = (x, y, c) => bp.set([...c, 255], (y * BW + x) * 4); ROCKET.slice(1, 15).forEach((r, y) => [...r.slice(3, 13)].forEach((c, x) => RC[c] && dot1(x, y, RC[c]))); let bx = 15; for (const ch of word) { if (ch !== ' ') FONT[ch].split(' ').forEach((r, y) => [...r].forEach((b, x) => b === '1' && dot1(bx + x, 4 + y, [255, 255, 255]))); bx += wide(ch) + 1; }
const bh = Buffer.from(head); bh.writeUInt32BE(BW); bh.writeUInt32BE(BH, 4); const br = []; for (let y = 0; y < BH; y++) br.push(Buffer.from([0]), bp.subarray(y * BW * 4, (y + 1) * BW * 4)); const boot = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', bh), chunk('IDAT', zlib.deflateSync(Buffer.concat(br))), chunk('IEND', Buffer.alloc(0))]);

const sq = Buffer.alloc(14 * 14 * 4); ROCKET.slice(1, 15).forEach((r, y) => [...r.slice(1, 15)].forEach((c, x) => RC[c] && sq.set([...RC[c], 255], (y * 14 + x) * 4))); const sh = Buffer.from(head); sh.writeUInt32BE(14); sh.writeUInt32BE(14, 4); const sr = []; for (let y = 0; y < 14; y++) sr.push(Buffer.from([0]), sq.subarray(y * 56, y * 56 + 56)); const rocketPic = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', sh), chunk('IDAT', zlib.deflateSync(Buffer.concat(sr))), chunk('IEND', Buffer.alloc(0))]);

// ---- words, in the languages the app speaks. Mod names and descriptions are in English.
const KEYS = ['enabled', 'disabled', 'search', 'all', 'on', 'favorites', 'favorite', 'settings', 'profile', 'move', 'done', 'nothing', 'place', 'auto', 'reset', 'press', 'none', 'drag', 'nohud', 'servers', 'cosmetics', 'join', 'noservers', 'reconnect', 'newpacks', 'mypacks', 'add', 'adding', 'added', 'failed', 'loading', 'offline', 'nopacks', 'singleplayer', 'online', 'background', 'menu', 'quickplay', 'nogames', 'play', 'recent', 'dropphoto', 'badphoto', 'space', 'photos', 'worlds', 'zoom', 'dim', 'blur', 'resetview', 'dragzoom', 'playonce', 'nophotos', 'noworlds', 'noservers2', 'character', 'side', 'left', 'middle', 'right', 'emote', 'animation'];
const LANG = {
  en_us: ["Enabled","Disabled","Search","All","On","Favorites","Favorite","Settings","Profile","Move things","Done","No mods here","Place","Automatic","Moved. Click to reset","Press a key","None","Drag things where you want them","Turn on a mod that shows something first","Recommended Servers","Cosmetics","Join","No servers yet. Press Play in the Space Client app while you are online, and the list will show up here.","Reconnect","New packs","My packs","Add","Adding...","Added","Try again","Loading...","Can't reach modrinth.com. Check your internet, then open this page again.","No packs found","Singleplayer","online","Background","Change menu","Play again","No games yet","Play","Recent","Drop a photo on this window to use it. Your screenshots are here too.","That file isn't a photo I can open. Try a PNG or JPG.","Space","Photos","My worlds","Zoom","Dim","Blur","Reset","Scroll to zoom, drag to move","This icon is tiny. Play there once and a sharp picture is saved","No photos yet. Drop one on this window","No worlds yet","No servers yet","My character","Where it stands","Left","Middle","Right","Emote","Animation"],
  es_es: ["Activado","Desactivado","Buscar","Todos","Activos","Favoritos","Favorito","Ajustes","Perfil","Mover","Listo","No hay mods aquí","Posición","Automática","Movido. Clic para restablecer","Pulsa una tecla","Ninguna","Arrastra las cosas adonde quieras","Primero activa un mod que muestre algo","Servidores recomendados","Cosméticos","Entrar","Aún no hay servidores. Pulsa Jugar en la app Space Client con conexión y la lista aparecerá aquí.","Reconectar","Paquetes nuevos","Mis paquetes","Añadir","Añadiendo...","Añadido","Reintentar","Cargando...","No se puede conectar con modrinth.com. Revisa tu conexión y vuelve a abrir esta página.","No se encontraron paquetes","Un jugador","en línea","Fondo","Cambiar menú","Volver a jugar","Aún no hay partidas","Jugar","Reciente","Suelta una foto en esta ventana para usarla. Tus capturas también están aquí.","No puedo abrir ese archivo. Prueba con un PNG o JPG.","Espacio","Fotos","Mis mundos","Zoom","Oscurecer","Desenfoque","Restablecer","Rueda para el zoom, arrastra para mover","Este icono es muy pequeño. Juega ahí una vez y se guarda una imagen nítida","Aún no hay fotos. Suelta una en esta ventana","Aún no hay mundos","Aún no hay servidores","Mi personaje","Dónde está","Izquierda","Centro","Derecha","Gesto","Animación"],
  fr_fr: ["Activé","Désactivé","Rechercher","Tous","Actifs","Favoris","Favori","Paramètres","Profil","Déplacer","Terminé","Aucun mod ici","Position","Automatique","Déplacé. Clic pour réinitialiser","Appuyez sur une touche","Aucune","Faites glisser les éléments où vous voulez","Activez d'abord un mod qui affiche quelque chose","Serveurs recommandés","Cosmétiques","Rejoindre","Pas encore de serveurs. Appuyez sur Jouer dans l'app Space Client en étant en ligne et la liste apparaîtra ici.","Se reconnecter","Nouveaux packs","Mes packs","Ajouter","Ajout...","Ajouté","Réessayer","Chargement...","Impossible de joindre modrinth.com. Vérifiez votre connexion, puis rouvrez cette page.","Aucun pack trouvé","Solo","en ligne","Arrière-plan","Changer de menu","Rejouer","Aucune partie","Jouer","Récent","Déposez une photo sur cette fenêtre pour l'utiliser. Vos captures sont ici aussi.","Impossible d'ouvrir ce fichier. Essayez un PNG ou un JPG.","Espace","Photos","Mes mondes","Zoom","Assombrir","Flou","Réinitialiser","Molette pour zoomer, glisser pour déplacer","Cette icône est minuscule. Jouez-y une fois et une image nette sera gardée","Aucune photo. Déposez-en une sur cette fenêtre","Aucun monde","Aucun serveur","Mon personnage","Où il se tient","Gauche","Milieu","Droite","Emote","Animation"],
  de_de: ["Aktiviert","Deaktiviert","Suchen","Alle","Aktiv","Favoriten","Favorit","Einstellungen","Profil","Verschieben","Fertig","Hier sind keine Mods","Position","Automatisch","Verschoben. Klick setzt zurück","Taste drücken","Keine","Zieh alles dorthin, wo du es haben willst","Aktiviere zuerst einen Mod, der etwas anzeigt","Empfohlene Server","Kosmetik","Beitreten","Noch keine Server. Drücke in der Space-Client-App auf Spielen, während du online bist, dann erscheint die Liste hier.","Neu verbinden","Neue Pakete","Meine Pakete","Hinzufügen","Lädt...","Hinzugefügt","Nochmal","Lädt...","modrinth.com ist nicht erreichbar. Prüfe dein Internet und öffne diese Seite noch einmal.","Keine Pakete gefunden","Einzelspieler","online","Hintergrund","Menü wechseln","Weiterspielen","Noch keine Spiele","Spielen","Zuletzt","Zieh ein Foto auf dieses Fenster, um es zu benutzen. Deine Screenshots sind auch hier.","Diese Datei lässt sich nicht öffnen. Nimm ein PNG oder JPG.","Weltraum","Fotos","Meine Welten","Zoom","Abdunkeln","Unschärfe","Zurücksetzen","Scrollen zum Zoomen, ziehen zum Bewegen","Dieses Bild ist winzig. Spiel dort einmal, dann wird ein scharfes gespeichert","Noch keine Fotos. Zieh eins auf dieses Fenster","Noch keine Welten","Noch keine Server","Meine Figur","Wo sie steht","Links","Mitte","Rechts","Emote","Animation"],
  pt_br: ["Ativado","Desativado","Buscar","Todos","Ativos","Favoritos","Favorito","Configurações","Perfil","Mover","Pronto","Nenhum mod aqui","Posição","Automática","Movido. Clique para redefinir","Pressione uma tecla","Nenhuma","Arraste as coisas para onde quiser","Primeiro ative um mod que mostre algo","Servidores recomendados","Cosméticos","Entrar","Ainda não há servidores. Aperte Jogar no app Space Client com internet e a lista aparecerá aqui.","Reconectar","Pacotes novos","Meus pacotes","Adicionar","Adicionando...","Adicionado","Tentar de novo","Carregando...","Não foi possível acessar modrinth.com. Verifique sua internet e abra esta página de novo.","Nenhum pacote encontrado","Um jogador","online","Fundo","Trocar menu","Jogar de novo","Nenhum jogo ainda","Jogar","Recente","Solte uma foto nesta janela para usá-la. Suas capturas também estão aqui.","Não consigo abrir esse arquivo. Tente um PNG ou JPG.","Espaço","Fotos","Meus mundos","Zoom","Escurecer","Desfoque","Redefinir","Role para dar zoom, arraste para mover","Este ícone é minúsculo. Jogue lá uma vez e uma imagem nítida será salva","Nenhuma foto ainda. Solte uma nesta janela","Nenhum mundo ainda","Nenhum servidor ainda","Meu personagem","Onde fica","Esquerda","Meio","Direita","Emote","Animação"],
  ar_sa: ["مفعّل","معطّل","بحث","الكل","المفعّلة","المفضلة","مفضل","الإعدادات","الملف","نقل العناصر","تم","لا توجد مودات هنا","المكان","تلقائي","تم نقله. انقر لإعادته","اضغط مفتاحًا","لا شيء","اسحب العناصر إلى المكان الذي تريده","فعّل أولًا مودًا يعرض شيئًا","خوادم موصى بها","المظهر","انضمام","لا توجد خوادم بعد. اضغط لعب في تطبيق Space Client وأنت متصل بالإنترنت وستظهر القائمة هنا.","إعادة الاتصال","حزم جديدة","حزمي","إضافة","جارٍ الإضافة...","تمت الإضافة","إعادة المحاولة","جارٍ التحميل...","تعذر الوصول إلى modrinth.com. تحقق من الإنترنت ثم افتح هذه الصفحة مرة أخرى.","لم يتم العثور على حزم","لاعب واحد","متصل","الخلفية","تغيير القائمة","العب مجددًا","لا ألعاب بعد","لعب","الأخيرة","أفلت صورة على هذه النافذة لاستخدامها. لقطات الشاشة هنا أيضًا.","تعذر فتح هذا الملف. جرّب PNG أو JPG.","الفضاء","الصور","عوالمي","تكبير","تعتيم","ضبابية","إعادة ضبط","مرّر للتكبير، واسحب للتحريك","هذه الأيقونة صغيرة. العب هناك مرة لحفظ صورة واضحة","لا صور بعد. أفلت صورة على هذه النافذة","لا عوالم بعد","لا خوادم بعد","شخصيتي","مكان الوقوف","يسار","وسط","يمين","حركة تعبيرية","حركة"],
};
// words for the looks and the mod groups: 
const MORE = ['looks', 'visual', 'gameplay', 'buy', 'wear', 'takeoff', 'owned', 'hats', 'face', 'back', 'auras', 'pets', 'emotes', 'nopurse', 'onlyyou', 'emotenote', 'packs', 'serverlist'], MOREIN = {
  en_us: ['Looks', 'Visual', 'Gameplay', 'Buy', 'Wear', 'Take off', 'Yours', 'Hats', 'Face', 'Back', 'Auras', 'Pets', 'Emotes', 'Start the game from the Space Client app to use your orbs', 'Click a look to try it on. Only you see your looks', 'Emotes need the Emotecraft mod. They are added at your next Play', 'Packs', 'Servers'],
  es_es: ['Aspecto', 'Visual', 'Juego', 'Comprar', 'Ponerse', 'Quitar', 'Tuyo', 'Gorros', 'Cara', 'Espalda', 'Auras', 'Mascotas', 'Gestos', 'Inicia el juego desde la app Space Client para usar tus orbes', 'Haz clic para probarlo. Solo tú ves tu aspecto', 'Los gestos necesitan el mod Emotecraft. Se añaden en tu próximo Jugar', 'Paquetes', 'Servidores'],
  fr_fr: ['Apparence', 'Visuel', 'Jeu', 'Acheter', 'Porter', 'Retirer', 'À vous', 'Chapeaux', 'Visage', 'Dos', 'Auras', 'Compagnons', 'Emotes', "Lancez le jeu depuis l'app Space Client pour utiliser vos orbes", 'Cliquez pour essayer. Vous seul voyez votre apparence', 'Les emotes ont besoin du mod Emotecraft. Elles sont ajoutées au prochain Jouer', 'Packs', 'Serveurs'],
  de_de: ['Aussehen', 'Optik', 'Spiel', 'Kaufen', 'Anziehen', 'Ausziehen', 'Deins', 'Hüte', 'Gesicht', 'Rücken', 'Auren', 'Begleiter', 'Emotes', 'Starte das Spiel über die Space-Client-App, um deine Orbs zu nutzen', 'Klick zum Anprobieren. Nur du siehst dein Aussehen', 'Emotes brauchen den Mod Emotecraft. Sie kommen beim nächsten Spielen dazu', 'Pakete', 'Server'],
  pt_br: ['Visual', 'Imagem', 'Jogo', 'Comprar', 'Usar', 'Tirar', 'Seu', 'Chapéus', 'Rosto', 'Costas', 'Auras', 'Mascotes', 'Emotes', 'Inicie o jogo pelo app Space Client para usar seus orbes', 'Clique para experimentar. Só você vê seu visual', 'Emotes precisam do mod Emotecraft. Eles entram no próximo Jogar', 'Pacotes', 'Servidores'],
  ar_sa: ['المظهر', 'مرئي', 'اللعب', 'شراء', 'ارتداء', 'خلع', 'لك', 'قبعات', 'الوجه', 'الظهر', 'هالات', 'رفاق', 'حركات', 'شغّل اللعبة من تطبيق Space Client لاستخدام كراتك', 'انقر للتجربة. أنت فقط ترى مظهرك', 'تحتاج الحركات إلى مود Emotecraft وتُضاف عند اللعب القادم', 'الحزم', 'الخوادم'],
};
KEYS.push(...MORE); for (const l of Object.keys(LANG)) LANG[l].push(...MOREIN[l]);
// Online worlds
const ONLINE = {
  "en_us": [
    "Play with friends",
    "Go online",
    "Stop sharing",
    "Copy address",
    "Copied",
    "Getting an address...",
    "Send this address to your friends. In Java they pick Multiplayer, then Direct Connection.",
    "On Home in the Space Client app, press Add online worlds. Then press Play again.",
    "Up to 8 players, you included. Anyone who has the address can try to join, so only give it to friends.",
    "Open a singleplayer world first.",
    "No address came. Check your internet, press Stop sharing and try again."
  ],
  "es_es": [
    "Jugar con amigos",
    "Abrir en línea",
    "Dejar de compartir",
    "Copiar dirección",
    "Copiada",
    "Buscando una dirección...",
    "Envía esta dirección a tus amigos. En Java eligen Multijugador y luego Conexión directa.",
    "En Inicio de la app Space Client, pulsa Add online worlds. Luego pulsa Jugar otra vez.",
    "Hasta 8 jugadores, contándote a ti. Quien tenga la dirección puede intentar entrar, así que dásela solo a amigos.",
    "Abre primero un mundo de un jugador.",
    "No llegó ninguna dirección. Revisa tu internet, deja de compartir e inténtalo otra vez."
  ],
  "fr_fr": [
    "Jouer entre amis",
    "Mettre en ligne",
    "Arrêter le partage",
    "Copier l'adresse",
    "Copiée",
    "Recherche d'une adresse...",
    "Envoyez cette adresse à vos amis. Sur Java, ils choisissent Multijoueur puis Connexion directe.",
    "Sur l'accueil de l'app Space Client, appuyez sur Add online worlds. Puis relancez avec Jouer.",
    "Jusqu'à 8 joueurs, vous compris. Toute personne ayant l'adresse peut essayer d'entrer : ne la donnez qu'à des amis.",
    "Ouvrez d'abord un monde solo.",
    "Aucune adresse reçue. Vérifiez votre connexion, arrêtez le partage et réessayez."
  ],
  "de_de": [
    "Mit Freunden spielen",
    "Online gehen",
    "Teilen beenden",
    "Adresse kopieren",
    "Kopiert",
    "Adresse wird geholt...",
    "Schick diese Adresse deinen Freunden. In Java wählen sie Mehrspieler und dann Direkte Verbindung.",
    "Drück in der Space-Client-App auf der Startseite Add online worlds. Dann starte neu mit Spielen.",
    "Bis zu 8 Spieler, du eingeschlossen. Jeder mit der Adresse kann versuchen beizutreten, gib sie nur Freunden.",
    "Öffne zuerst eine Einzelspielerwelt.",
    "Keine Adresse erhalten. Prüf dein Internet, beende das Teilen und versuch es noch einmal."
  ],
  "pt_br": [
    "Jogar com amigos",
    "Ficar online",
    "Parar de compartilhar",
    "Copiar endereço",
    "Copiado",
    "Buscando um endereço...",
    "Envie este endereço aos seus amigos. No Java, eles escolhem Multijogador e depois Conexão direta.",
    "No Início do app Space Client, aperte Add online worlds. Depois aperte Jogar de novo.",
    "Até 8 jogadores, contando você. Quem tiver o endereço pode tentar entrar, então passe só para amigos.",
    "Abra primeiro um mundo de um jogador.",
    "Nenhum endereço chegou. Confira sua internet, pare de compartilhar e tente de novo."
  ],
  "ar_sa": [
    "العب مع الأصدقاء",
    "افتح العالم للإنترنت",
    "أوقف المشاركة",
    "انسخ العنوان",
    "تم النسخ",
    "جارٍ الحصول على عنوان...",
    "أرسل هذا العنوان إلى أصدقائك. في جافا يختارون اللعب الجماعي ثم الاتصال المباشر.",
    "في الصفحة الرئيسية لتطبيق Space Client اضغط Add online worlds ثم اضغط العب مرة أخرى.",
    "حتى 8 لاعبين وأنت منهم. أي شخص لديه العنوان يمكنه محاولة الدخول، فأعطه لأصدقائك فقط.",
    "افتح عالمًا فرديًا أولًا.",
    "لم يصل أي عنوان. تحقق من الإنترنت وأوقف المشاركة ثم حاول مرة أخرى."
  ]
};
KEYS.push('friends', 'goonline', 'gooffline', 'copyaddress', 'copied', 'getaddress', 'sendaddress', 'needonline', 'whojoins', 'openworld', 'noaddress'); for (const l of Object.keys(LANG)) LANG[l].push(...ONLINE[l]);
// My Mods: {0} and {1} are filled in by the page
const MINE = {
  en_us: ['My Mods', 'Installed', 'Add mods', '{0} needs this mod. Turn {0} off first.', 'Also turned on: {0}', '{0} needs "{1}", which isn\'t here.', '{0} doesn\'t work together with {1}.', '{0} has no version for Minecraft {1}.', 'This mod couldn\'t be added. Check your internet and try again.', 'The file couldn\'t be changed. Close Minecraft and do it in the Space Client app.', 'Changes after a restart', 'To finish, close Minecraft and press Play in the Space Client app.', 'Changes to these mods count from the next time Minecraft starts.'],
  es_es: ['Mis mods', 'Instalados', 'Añadir mods', '{0} necesita este mod. Desactiva {0} primero.', 'También activado: {0}', '{0} necesita "{1}", que no está aquí.', '{0} no funciona junto con {1}.', '{0} no tiene versión para Minecraft {1}.', 'No se pudo añadir el mod. Revisa tu internet e inténtalo otra vez.', 'No se pudo cambiar el archivo. Cierra Minecraft y hazlo en la app Space Client.', 'Cambia al reiniciar', 'Para terminar, cierra Minecraft y pulsa Jugar en la app Space Client.', 'Los cambios en estos mods cuentan desde el próximo inicio de Minecraft.'],
  fr_fr: ['Mes mods', 'Installés', 'Ajouter', '{0} a besoin de ce mod. Désactivez d\'abord {0}.', 'Aussi activé : {0}', '{0} a besoin de « {1} », qui n\'est pas là.', '{0} ne fonctionne pas avec {1}.', '{0} n\'a pas de version pour Minecraft {1}.', 'Ce mod n\'a pas pu être ajouté. Vérifiez votre connexion et réessayez.', 'Le fichier n\'a pas pu être modifié. Fermez Minecraft et faites-le dans l\'app Space Client.', 'Change au redémarrage', 'Pour finir, fermez Minecraft et appuyez sur Jouer dans l\'app Space Client.', 'Les changements comptent au prochain démarrage de Minecraft.'],
  de_de: ['Meine Mods', 'Installiert', 'Mods hinzufügen', '{0} braucht diesen Mod. Schalte zuerst {0} aus.', 'Auch eingeschaltet: {0}', '{0} braucht "{1}", das fehlt hier.', '{0} funktioniert nicht zusammen mit {1}.', '{0} hat keine Version für Minecraft {1}.', 'Der Mod konnte nicht hinzugefügt werden. Prüf dein Internet und versuch es noch einmal.', 'Die Datei konnte nicht geändert werden. Schließ Minecraft und mach es in der Space-Client-App.', 'Ändert sich beim Neustart', 'Zum Abschließen: Minecraft schließen und in der Space-Client-App auf Spielen drücken.', 'Änderungen an diesen Mods gelten ab dem nächsten Start von Minecraft.'],
  pt_br: ['Meus mods', 'Instalados', 'Adicionar mods', '{0} precisa deste mod. Desative {0} primeiro.', 'Também ativado: {0}', '{0} precisa de "{1}", que não está aqui.', '{0} não funciona junto com {1}.', '{0} não tem versão para o Minecraft {1}.', 'Não foi possível adicionar o mod. Confira sua internet e tente de novo.', 'Não foi possível mudar o arquivo. Feche o Minecraft e faça isso no app Space Client.', 'Muda ao reiniciar', 'Para terminar, feche o Minecraft e aperte Jogar no app Space Client.', 'As mudanças nesses mods valem a partir do próximo início do Minecraft.'],
  ar_sa: ['موداتي', 'المثبتة', 'إضافة مودات', '{0} يحتاج هذا المود. أوقف {0} أولًا.', 'تم تشغيل أيضًا: {0}', '{0} يحتاج "{1}" وهو غير موجود هنا.', '{0} لا يعمل مع {1}.', 'لا توجد نسخة من {0} لماينكرافت {1}.', 'تعذرت إضافة المود. تحقق من الإنترنت وحاول مرة أخرى.', 'تعذر تغيير الملف. أغلق ماينكرافت وافعل ذلك من تطبيق Space Client.', 'يتغير بعد إعادة التشغيل', 'للإنهاء، أغلق ماينكرافت واضغط العب في تطبيق Space Client.', 'تُطبق التغييرات على هذه المودات عند تشغيل ماينكرافت في المرة القادمة.'],
};
KEYS.push('mymods', 'modsin', 'modsadd', 'modneeded', 'modalso', 'modmissing', 'modclash', 'modnofit', 'modfailed', 'modstuck', 'modlater', 'modrestart', 'modwhen', 'themecolor', 'fpsnow', 'fpsaverage', 'fpslow', 'hubhint'); for (const l of Object.keys(LANG)) LANG[l].push(...MINE[l], { en_us: 'Menu color', es_es: 'Color del menú', fr_fr: 'Couleur du menu', de_de: 'Menüfarbe', pt_br: 'Cor do menu', ar_sa: 'لون القائمة' }[l], ...{ en_us: ['Now', 'Average', 'Slowest 1%'], es_es: ['Ahora', 'Media', '1% más lento'], fr_fr: ['Maintenant', 'Moyenne', '1 % le plus lent'], de_de: ['Jetzt', 'Schnitt', 'Langsamste 1%'], pt_br: ['Agora', 'Média', '1% mais lento'], ar_sa: ['الآن', 'المتوسط', 'أبطأ 1%'] }[l], { en_us: 'Drag to move, scroll to resize, right-click for settings', es_es: 'Arrastra para mover, rueda para el tamaño, clic derecho para ajustes', fr_fr: 'Glisse pour déplacer, molette pour la taille, clic droit pour les réglages', de_de: 'Ziehen: bewegen, Mausrad: Größe, Rechtsklick: Einstellungen', pt_br: 'Arraste para mover, role para o tamanho, botão direito para ajustes', ar_sa: 'اسحب للتحريك، مرر لتغيير الحجم، انقر يمينًا للإعدادات' }[l]);
const Lk = require(path.join(top, 'rocket-launcher', 'src', 'looks.js')), Em = require(path.join(top, 'rocket-launcher', 'src', 'emotes.js'));
const lookFiles = [[`assets/${id}/looks.json`, JSON.stringify({ looks: Lk.forGame(), emotes: Em.ALL.map(e => ({ id: e.id, name: e.name, price: e.price })) })], ...[...Lk.ALL, ...Em.ALL].map(l => [`assets/${id}/textures/looks/${l.id}.png`, Lk.picture(l)])];
for (const [l, v] of Object.entries(LANG)) if (v.length !== KEYS.length) throw new Error(`${l} has ${v.length} of ${KEYS.length} words`);

const J = o => JSON.stringify(o, null, 1);
for (const [g, v] of Object.entries(GAMES)) {
  const src = path.join(work, 'src-' + g), out = path.join(work, 'out-' + g), fill = s => { const t = s.replace(/\/\*(P|A|X|Y|D|PAN|FOG|TEX)\*\//g, (_, k) => v[k]); return process.env.STRICT ? t.replaceAll('require = 0', 'require = 1') : t; }; fs.mkdirSync(out, { recursive: true });
  for (const f of walk(path.join(__dirname, 'src'))) { const to = path.join(src, path.relative(path.join(__dirname, 'src'), f)); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, fill(fs.readFileSync(f, 'utf8'))); }
  for (const [n, [target, body]] of Object.entries(mixins)) { const to = path.join(src, pkg, n + '.java'); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, fill(`package ${pkg.replaceAll('/', '.')};\nimport org.spongepowered.asm.mixin.Mixin;\nimport org.spongepowered.asm.mixin.injection.*;\n@Mixin(value = ${target}.class${/^(Title|Pause)Mix$/.test(n) ? ", priority = 900" : ""}) ${body}\n`)); }
  const jar = path.join(dot, 'versions', g, g + '.jar'), z = Zip.open(jar);
  for (const f of walk(path.join(__dirname, 'src'))) { const t = fs.readFileSync(f, 'utf8'); if ((t.match(/(run|supply)Async\(/g) || []).length !== (t.match(/, Work\.POOL\)/g) || []).length) throw new Error(`${path.basename(f)}: background work has to use Work.POOL, see Work.java`); }
const lost = [...new Set(walk(path.join(__dirname, 'src')).flatMap(f => fs.readFileSync(f, 'utf8').match(/"(item|block)\/[a-z0-9_]+"/g) || []))].filter(p => !z.has(`assets/minecraft/textures/${p.slice(1, -1)}.png`)); if (lost.length) throw new Error(`${g} has no picture ${lost}`);
  try { execFileSync(path.join(jdk, 'javac.exe'), ['-nowarn', '-proc:none', '-Xlint:none', '-Xmaxerrs', '60', '--release', '25', '-encoding', 'UTF-8', '-d', out, '-cp', [jar, iconJar, ...libsOf(path.join(dot, 'versions', g, g + '.json')), ...fabric].join(path.delimiter), ...walk(src)], { stdio: ['ignore', 'inherit', 'inherit'] }); } catch { console.error(g + ': did not compile'); process.exit(1); }
  const files = [
    ['META-INF/MANIFEST.MF', 'Manifest-Version: 1.0\r\nFabric-Mapping-Namespace: official\r\n\r\n'],
    ['fabric.mod.json', J({ schemaVersion: 1, id, version: `${VERSION}+${g}`, name: 'Space Client menu', description: 'The Space Client start screen and the Space Mods menu. Press Right Shift in the game to open the menu.', authors: ['Space Client'], icon: `assets/${id}/textures/gui/logo.png`, environment: 'client', mixins: [`${id}.mixins.json`], depends: { fabricloader: '>=0.19.2', minecraft: v.mc, java: '>=25' }, recommends: { 'fabric-api': '*' } })],
    [`${id}.mixins.json`, J({ required: false, package: pkg.replaceAll('/', '.'), compatibilityLevel: 'JAVA_21', client: Object.keys(mixins), injectors: { defaultRequire: 0 } })], [`assets/${id}/textures/gui/logo.png`, png], [`assets/${id}/textures/gui/boot.png`, boot], [`assets/${id}/textures/gui/rocket.png`, rocketPic], ...lookFiles,
    ...Object.entries(LANG).map(([l, w]) => [`assets/${id}/lang/${l}.json`, J(Object.fromEntries(KEYS.map((k, i) => [`${id}.${k}`, w[i]])))]), ...walk(out).map(f => [path.relative(out, f).replaceAll('\\', '/'), fs.readFileSync(f)]),
  ];
  const to = path.join(top, 'rocket-launcher', 'mods', `${id}-${g}.jar`); fs.writeFileSync(to, makeZip(files)); console.log(`${g}: ${files.length} files, ${fs.statSync(to).size} bytes`);
}
fs.writeFileSync(path.join(work, 'logo.png'), png); console.log(path.join(work, 'logo.png'));
