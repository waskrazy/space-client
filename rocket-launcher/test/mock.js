'use strict';
// Stand-in for Mojang, Fabric and Modrinth so tests need no internet. Preload it before any src file.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
process.env.ROCKET_HOME = process.env.ROCKET_HOME || fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-test-')); process.env.ROCKET_NO_OPEN = '1';
process.env.ROCKET_DOTMC = process.env.ROCKET_DOTMC || path.join(process.env.ROCKET_HOME, 'dotmc'); process.env.ROCKET_CURSE = path.join(process.env.ROCKET_HOME, 'curse');
require('fs').mkdirSync(process.env.ROCKET_DOTMC, { recursive: true }); require('fs').writeFileSync(path.join(process.env.ROCKET_DOTMC, 'launcher_accounts.json'), JSON.stringify({ activeAccountLocalId: 'a', accounts: { a: { minecraftProfile: { name: 'Tester' } } } }));
const { makeZip } = require('../src/zip'), { hash } = require('../src/util'), zlib = require('zlib');
const files = new Map(), J = o => Buffer.from(JSON.stringify(o)), put = (u, b) => { files.set(u, b); return { url: u, sha1: hash(b), size: b.length }; };
// a tiny real PNG
const crc = zlib.crc32, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
const png = (r, g, b) => { const h = Buffer.alloc(13); h.writeUInt32BE(16, 0); h.writeUInt32BE(16, 4); h[8] = 8; h[9] = 6; const raw = Buffer.concat(Array.from({ length: 16 }, (_, y) => Buffer.from([0, ...Array.from({ length: 16 }, (_, x) => { const k = ((x >> 1) + (y >> 1)) % 3 * 18; return x + y < 3 || x + y > 27 ? [0, 0, 0, 0] : [r - k, g - k, b - k, 255]; }).flat()]))); return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); };
const jd = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-java-')); fs.writeFileSync(path.join(jd, 'Main.java'), 'public class Main{public static void main(String[] a)throws Exception{System.out.println("ARGS "+String.join("|",a));System.out.println("CP "+System.getProperty("java.class.path"));System.out.println("LOG "+System.getProperty("log4j.configurationFile"));}}');
execFileSync('javac', ['-d', jd, path.join(jd, 'Main.java')], { stdio: 'ignore' }); const cls = fs.readFileSync(path.join(jd, 'Main.class'));
const PF = { '1.20.1': 15, '1.21.1': 34, '1.21.4': 46, '26.3': 97 };
const mk = (id, type = 'release') => {
  const tex = id === '26.3' ? ['block/stone', 'block/dirt', 'item/new_sword'] : ['block/stone', 'block/dirt', 'item/diamond_sword', 'item/apple', 'gui/icons'];
  const jar = makeZip([['Main.class', cls], ['version.json', JSON.stringify({ pack_version: id === '26.3' ? { resource_major: 97, resource_minor: 1 } : { resource: PF[id] } })], ...tex.map((t, i) => [`assets/minecraft/textures/${t}.png`, png(90 + i * 30, 190 - i * 20, 170 + i * 12)]), ['assets/minecraft/lang/en_us.json', JSON.stringify({ 'item.minecraft.apple': 'Apple', 'item.minecraft.diamond': 'Diamond', 'block.minecraft.dirt': 'Dirt', 'block.minecraft.stone': 'Stone' })]]);
  const obj = Buffer.from('sound'), oh = hash(obj); put(`https://resources.download.minecraft.net/${oh.slice(0, 2)}/${oh}`, obj);
  const lib = put('https://libraries.minecraft.net/a/b/1/b-1.jar', makeZip([['x', 'y']])), log = put('https://piston-data.mojang.com/log.xml', Buffer.from('<x/>'));
  const v = { id, type, mainClass: 'Main', javaVersion: { component: 'java-runtime-delta', majorVersion: 21 }, assets: '17', assetIndex: { id: '17', ...put('https://piston-meta.mojang.com/ix.json', J({ objects: { 'a/b.ogg': { hash: oh, size: 5 } } })) }, downloads: { client: put(`https://piston-data.mojang.com/${id}.jar`, jar) },
    logging: { client: { argument: '-Dlog4j.configurationFile=${path}', file: { id: 'log.xml', ...log } } }, libraries: [{ name: 'a:b:1', downloads: { artifact: { path: 'a/b/1/b-1.jar', ...lib } } }, { name: 'a:mac:1', rules: [{ action: 'allow', os: { name: 'osx' } }], downloads: { artifact: { path: 'nope', url: 'https://nope/' } } }],
    arguments: { game: ['--username', '${auth_player_name}', '--version', '${version_name}', '--gameDir', '${game_directory}', '--accessToken', '${auth_access_token}', { rules: [{ action: 'allow', features: { is_demo_user: true } }], value: '--demo' }, { rules: [{ action: 'allow', features: { has_custom_resolution: true } }], value: ['--width', '${resolution_width}'] }], jvm: ['-Djava.library.path=${natives_directory}', '-cp', '${classpath}'] } };
  return { id, type, ...put(`https://piston-meta.mojang.com/${id}.json`, J(v)) };
};
const MC = ['26.3', '1.21.4', '1.21.1', '1.20.1']; const man = MC.map(x => mk(x)); man.splice(1, 0, { ...mk('26.4-snapshot-1', 'snapshot') });
put('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', J({ latest: { release: '26.3' }, versions: man }));
const sh = put('https://piston-data.mojang.com/java', Buffer.from('#!/bin/sh\nexec java "$@"\n')), rm = put('https://piston-meta.mojang.com/rt.json', J({ files: { bin: { type: 'directory' }, 'bin/java': { type: 'file', executable: true, downloads: { raw: sh } } } }));
put('https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json', J({ linux: { 'java-runtime-delta': [{ manifest: rm }] } }));
const fl = makeZip([['f', 'l']]); put('https://maven.fabricmc.net/net/fabricmc/fabric-loader/0.17.0/fabric-loader-0.17.0.jar', fl);
for (const m of MC) { put(`https://meta.fabricmc.net/v2/versions/loader/${m}`, J([{ loader: { version: '0.17.0', stable: true } }])); put(`https://meta.quiltmc.org/v3/versions/loader/${m}`, J([])); put(`https://meta.fabricmc.net/v2/versions/loader/${m}/0.17.0/profile/json`, J({ id: 'x', inheritsFrom: m, type: 'release', mainClass: 'Main', arguments: { game: [], jvm: ['-DFabric=1'] }, libraries: [{ name: 'net.fabricmc:fabric-loader:0.17.0', url: 'https://maven.fabricmc.net/' }] })); }
put('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json', J({ promos: { '1.20.1-latest': '47.4.0', '1.20.1-recommended': '47.4.0', '1.21.4-latest': '54.1.0' } })); put('https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge', J({ versions: ['21.1.9', '21.1.200', '21.4.5-beta', '21.4.100', '26.3.0.2-beta'] }));
// Forge installer whose Java main writes the version file, like the real one
fs.writeFileSync(path.join(jd, 'Inst.java'), 'import java.nio.file.*;public class Inst{public static void main(String[] a)throws Exception{if(!a[0].equals("--installClient"))System.exit(3);Path p=Paths.get(a[1],"versions","1.20.1-forge-47.4.0");Files.createDirectories(p);Files.write(p.resolve("1.20.1-forge-47.4.0.json"),"{\\"id\\":\\"1.20.1-forge-47.4.0\\",\\"inheritsFrom\\":\\"1.20.1\\",\\"mainClass\\":\\"Main\\",\\"libraries\\":[]}".getBytes());}}'); execFileSync('javac', ['-d', jd, path.join(jd, 'Inst.java')], { stdio: 'ignore' });
put('https://maven.minecraftforge.net/net/minecraftforge/forge/1.20.1-47.4.0/forge-1.20.1-47.4.0-installer.jar', makeZip([['META-INF/MANIFEST.MF', 'Manifest-Version: 1.0\nMain-Class: Inst\n\n'], ['Inst.class', fs.readFileSync(path.join(jd, 'Inst.class'))], ['install_profile.json', '{"spec":1,"version":"1.20.1-forge-47.4.0"}'], ['version.json', '{"id":"1.20.1-forge-47.4.0"}']]));

const mod = (id, name, mc, extra = {}) => makeZip([['fabric.mod.json', JSON.stringify({ schemaVersion: 1, id, name, version: '1.0', depends: { minecraft: mc }, ...extra })]]);
const P = {}, V = {};
function proj(id, slug, title, type, vers) {
  P[id] = { id, slug, title, project_type: type, icon_url: null, description: { mod: 'Makes the game run better in every way you can measure.', resourcepack: 'Clean textures that stay true to the originals.', shader: 'Soft light and moving water.', modpack: 'A small set of well chosen mods.' }[type] };
  vers.forEach(([vn, mc, loaders, buf, deps = [], fn = `${slug}-${vn}.${type === 'mod' ? 'jar' : type === 'modpack' ? 'mrpack' : 'zip'}`]) => { const f = put(`https://cdn.modrinth.com/data/${id}/${fn}`, buf), v = { id: `${id}-${vn}`, project_id: id, version_number: vn, version_type: 'release', game_versions: mc, loaders, dependencies: deps.map(d => ({ project_id: d, dependency_type: 'required' })), files: [{ url: f.url, filename: fn, primary: true, size: f.size, hashes: { sha1: f.sha1, sha512: hash(buf, 'sha512') } }] }; V[v.id] = v; });
}
proj('FAPI', 'fabric-api', 'Fabric API', 'mod', MC.map(m => [`1+${m}`, [m], ['fabric'], mod('fabric-api', 'Fabric API', m)]));
proj('SOD', 'sodium', 'Sodium', 'mod', [['0.6+1.21.4', ['1.21.4'], ['fabric'], mod('sodium', 'Sodium', '1.21.4'), ['FAPI']], ['0.5+1.20.1', ['1.20.1'], ['fabric'], mod('sodium', 'Sodium', '1.20.1')]]);
proj('IRIS', 'iris', 'Iris', 'mod', [['1.8', ['1.21.4'], ['fabric'], mod('iris', 'Iris Shaders', '1.21.4'), ['SOD']]]);
proj('OLD', 'old-mod', 'Lantern Trails', 'mod', [['2.0', ['1.20', '1.20.1'], ['forge', 'fabric'], mod('lantern', 'Lantern Trails', '~1.20')]]);
const rp = f => makeZip([['pack.mcmeta', JSON.stringify({ pack: { pack_format: f, description: '§aNice' } })], ['assets/minecraft/x', '']]);
proj('RP', 'clean-stone', 'Clean Stone', 'resourcepack', [['2', ['1.21.4'], ['minecraft'], rp(46)], ['1', ['1.20.1'], ['minecraft'], rp(15)]]);
proj('SH', 'soft-light', 'Soft Light', 'shader', [['1', ['1.21.4', '1.21.1'], ['iris'], makeZip([['shaders/final.fsh', 'x']])]]);
const sf = V['SOD-0.5+1.20.1'].files[0];
const pack = (evil) => makeZip([['modrinth.index.json', JSON.stringify({ formatVersion: 1, game: 'minecraft', versionId: '1', name: 'Tiny Pack', files: [{ path: evil || 'mods/' + sf.filename, hashes: sf.hashes, env: { client: 'required' }, downloads: [sf.url], fileSize: sf.size }, { path: 'mods/serveronly.jar', hashes: { sha1: 'x' }, env: { client: 'unsupported' }, downloads: ['https://cdn.modrinth.com/none'] }], dependencies: { minecraft: '1.20.1', 'fabric-loader': '0.17.0' } })], ['overrides/config/a.txt', 'one'], ['client-overrides/config/a.txt', 'two'], ['overrides/options.txt', 'fov:1']]);
proj('MP', 'tiny-pack', 'Tiny Pack', 'modpack', [['1', ['1.20.1'], ['fabric'], pack()]]);

const real = globalThis.fetch;
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url); if (u.hostname === '127.0.0.1') return real(url, o); if (process.env.MOCK_OFFLINE || module.exports.offline) throw new TypeError('offline');
  if (files.has(String(url))) return new Response(files.get(String(url)));
  if (u.host === 'api.modrinth.com') {
    const p = u.pathname.replace('/v2/', '').split('/').map(decodeURIComponent), q = k => JSON.parse(u.searchParams.get(k) || 'null'), js = x => Response.json(x), by = s => Object.values(P).find(x => x.id === s || x.slug === s);
    if (p[0] === 'search') { const f = q('facets').map(g => g.map(x => x.split(/:(.*)/s))), t = (u.searchParams.get('query') || '').toLowerCase(); const hits = Object.values(P).map(x => { const vs = Object.values(V).filter(v => v.project_id === x.id); return { ...x, project_id: x.id, author: 'someone', downloads: 1234567, versions: [...new Set(vs.flatMap(v => v.game_versions))], categories: [...new Set(vs.flatMap(v => v.loaders))] }; }).filter(h => h.title.toLowerCase().includes(t) && f.every(g => g.some(([k, v]) => k === 'project_type' ? h.project_type === v : h[k].includes(v)))); return js({ hits, total_hits: hits.length }); }
    if (p[0] === 'project' && by(p[1])) return p[2] ? js(Object.values(V).filter(v => v.project_id === by(p[1]).id && (!q('loaders') || v.loaders.some(l => q('loaders').includes(l))) && (!q('game_versions') || v.game_versions.some(l => q('game_versions').includes(l))))) : js(by(p[1]));
    if (p[0] === 'version' && V[p[1]]) return js(V[p[1]]); if (p[0] === 'projects') return js(q('ids').map(i => P[i]));
    if (p[0] === 'version_files') { const out = {}; for (const h of JSON.parse(o.body).hashes) { const v = Object.values(V).find(v => v.files[0].hashes.sha1 === h); if (v) out[h] = v; } return js(out); }
  }
  return new Response('{}', { status: 404 });
};
module.exports = { P, V, files, mod, rp, pack, offline: false };
