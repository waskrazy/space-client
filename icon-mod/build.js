'use strict';
// Builds space-client-icon.jar with the Java compiler that comes with Minecraft, against each installed game version, and puts it in the app.
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const work = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-build-')), top = path.join(__dirname, '..'), { makeZip } = require(path.join(top, 'rocket-launcher', 'src', 'zip.js'));
const dot = path.join(process.env.APPDATA, '.minecraft'), jdk = process.env.JDK_BIN || path.join(process.env.LOCALAPPDATA, 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', 'runtime', 'java-runtime-epsilon', 'windows-x64', 'java-runtime-epsilon', 'bin');
const VERSION = '1.1.0', GAMES = (process.env.GAMES || '26.1.2,26.2,26.3,26.4').split(','), pkg = 'spaceclient/icon/mixin';
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const mixins = {
  AvatarData: `import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.world.entity.Avatar;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(Avatar.class) public interface AvatarData {
  @Accessor("DATA_PLAYER_MODE_CUSTOMISATION") static EntityDataAccessor<Byte> parts() { throw new AssertionError(); }
}`,
  SendParts: `import net.minecraft.client.Options;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
@Mixin(Options.class) public class SendParts {
  @ModifyArg(method = "buildPlayerInformation", at = @At(value = "INVOKE", target = "Lnet/minecraft/server/level/ClientInformation;<init>(Ljava/lang/String;ILnet/minecraft/world/entity/player/ChatVisiblity;ZILnet/minecraft/world/entity/HumanoidArm;ZZLnet/minecraft/server/level/ParticleStatus;)V"), index = 4, require = 0)
  private int spaceclient$mark(int parts) { return spaceclient.icon.Icon.mark(parts); }
}`,
  NameTag: `import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(EntityRenderer.class) public class NameTag {
  @Inject(method = "getNameTag", at = @At("RETURN"), cancellable = true, require = 0)
  private void spaceclient$icon(Entity e, CallbackInfoReturnable<Component> r) { if (e instanceof Player p && r.getReturnValue() != null && spaceclient.icon.Icon.has(p)) r.setReturnValue(spaceclient.icon.Icon.before(r.getReturnValue())); }
}`,
  PlayerList: `import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(PlayerTabOverlay.class) public class PlayerList {
  @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true, require = 0)
  private void spaceclient$icon(PlayerInfo i, CallbackInfoReturnable<Component> r) { if (spaceclient.icon.Icon.has(i.getProfile().id())) r.setReturnValue(spaceclient.icon.Icon.inList(r.getReturnValue())); }
}`,
  SkinOptions: `import net.minecraft.client.Options;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.options.*;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(SkinCustomizationScreen.class) public abstract class SkinOptions extends OptionsSubScreen {
  private SkinOptions(Screen s, Options o, Component c) { super(s, o, c); }
  @Inject(method = "addOptions", at = @At("TAIL"), require = 0)
  private void spaceclient$switch(CallbackInfo c) { if (list != null && spaceclient.icon.Icon.READY) list.addSmall(spaceclient.icon.Icon.option()); }
}`,
};
const src = path.join(work, 'src'); for (const [n, s] of Object.entries(mixins)) { const f = path.join(src, pkg, `${n}.java`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `package ${pkg.replaceAll('/', '.')};\n${s}\n`); }
const sources = [...walk(path.join(__dirname, 'src')), ...walk(src)];
const fabric = walk(path.join(dot, 'libraries', 'net', 'fabricmc')).filter(f => /[\\/](sponge-mixin|fabric-loader)-[^\\/]*\.jar$/.test(f)).sort().reverse(), libsOf = g => JSON.parse(fs.readFileSync(process.env['JSON_' + g.replaceAll('.', '_')] || path.join(dot, 'versions', g, g + '.json'))).libraries.map(l => l.downloads?.artifact?.path).filter(Boolean).map(p => path.join(dot, 'libraries', p)).filter(p => fs.existsSync(p));
let classes; for (const g of GAMES) { // the same source has to fit every version; the oldest build is the one that ships
  const out = path.join(work, 'out-' + g); fs.mkdirSync(out); const jar = process.env['JAR_' + g.replaceAll('.', '_')] || path.join(dot, 'versions', g, `${g}.jar`);
  execFileSync(path.join(jdk, 'javac.exe'), ['-nowarn', '-proc:none', '-Xlint:none', '--release', '25', '-encoding', 'UTF-8', '-d', out, '-cp', [jar, ...libsOf(g), ...fabric].join(path.delimiter), ...sources], { stdio: ['ignore', 'inherit', 'pipe'] });
  const now = walk(out).map(f => [path.relative(out, f).replaceAll('\\', '/'), fs.readFileSync(f)]), same = !classes || now.length === classes.length && now.every(([n, b], k) => n === classes[k][0] && b.equals(classes[k][1])); console.log(`${g}: compiled, ${classes ? same ? 'identical to the first' : 'DIFFERENT from the first' : 'first'}`); if (!same) process.exitCode = 1; classes = classes || now;
}

// ---- the picture: the rocket on nothing, 16 by 16
const rocket = ['................', '.......rr.......', '......rrrr......', '......wwwg......', '.....wwwwgg.....', '.....wkkkkg.....', '.....wkbbkg.....', '.....wkbbkg.....', '.....wkkkkg.....', '....rwwwwggr....', '...rrwwwwggrr...', '...rrrrrrrrrr...', '...rr.yooy.rr...', '......yooy......', '.......yy.......', '................'];
const C = { r: [224, 58, 47], w: [246, 249, 250], g: [198, 213, 220], k: [16, 40, 59], b: [92, 191, 232], y: [255, 181, 46], o: [255, 122, 46] }, raw = []; for (const l of rocket) { raw.push(0); for (const c of l) raw.push(...C[c] || [0, 0, 0], C[c] ? 255 : 0); }
const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), e = Buffer.alloc(4); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
const h = Buffer.alloc(13); h.writeUInt32BE(16); h.writeUInt32BE(16, 4); h[8] = 8; h[9] = 6; const png = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]);

const LANG = {
  en_us: ['Space Client icon', 'Shows the Space Client icon by your name to other Space Client players.'], ar_sa: ['أيقونة Space Client', 'تعرض أيقونة Space Client بجانب اسمك للاعبي Space Client الآخرين.'], es_es: ['Icono de Space Client', 'Muestra el icono de Space Client junto a tu nombre a otros jugadores de Space Client.'],
  fr_fr: ['Icône Space Client', "Affiche l'icône Space Client à côté de votre nom pour les autres joueurs de Space Client."], de_de: ['Space-Client-Symbol', 'Zeigt anderen Space-Client-Spielern das Space-Client-Symbol neben deinem Namen.'], pt_br: ['Ícone do Space Client', 'Mostra o ícone do Space Client ao lado do seu nome para outros jogadores do Space Client.'],
};
const J = o => JSON.stringify(o, null, 1), id = 'space-client-icon', files = [
  ['META-INF/MANIFEST.MF', 'Manifest-Version: 1.0\r\nFabric-Mapping-Namespace: official\r\n\r\n'],
  ['fabric.mod.json', J({ schemaVersion: 1, id, version: VERSION, name: 'Space Client icon', description: 'Shows the Space Client icon beside the names of people who play with Space Client. Turn yours off in Options > Skin Customization.', authors: ['Space Client'], icon: `assets/${id}/textures/font/icon.png`, environment: 'client', mixins: [`${id}.mixins.json`], depends: { fabricloader: '>=0.19.2', minecraft: '>=26.1.2 <26.5-', java: '>=25' }, recommends: { 'fabric-api': '*' } })],
  [`${id}.mixins.json`, J({ required: false, package: pkg.replaceAll('/', '.'), compatibilityLevel: 'JAVA_21', client: Object.keys(mixins), injectors: { defaultRequire: 0 } })],
  [`assets/${id}/font/icon.json`, J({ providers: [{ type: 'bitmap', file: `${id}:font/icon.png`, height: 18, ascent: 13, chars: ['\ue000'] }, { type: 'bitmap', file: `${id}:font/icon.png`, height: 11, ascent: 9, chars: ['\ue001'] }] })], [`assets/${id}/textures/font/icon.png`, png],
  ...Object.entries(LANG).map(([l, [a, b]]) => [`assets/${id}/lang/${l}.json`, J({ [`${id}.option`]: a, [`${id}.tooltip`]: b })]), ...classes,
];
const to = path.join(top, 'rocket-launcher', 'mods', `${id}.jar`); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, makeZip(files)); fs.writeFileSync(path.join(work, 'icon.png'), png); console.log(`${files.length} files, ${fs.statSync(to).size} bytes, work ${work}`);
