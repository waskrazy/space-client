# Space Client

A launcher for Minecraft Java and Bedrock. Pick any version, add mods, resource packs, shaders and modpacks, and get told when something is made for a different version.

## Start it (Windows)

**With the installer:** open **Space-Client-Setup.exe** and click through it. It brings Node.js along and puts Space Client on your desktop. To update, open a newer installer. To remove it, use **Installed apps** in Windows Settings.

**With the zip:** right-click the zip, choose **Extract All**, open the folder and double-click **Start Space Client**. The first time it downloads Node.js (about 80 MB) from nodejs.org and checks it. Keep the small black window open while you play; it closes when you close Space Client. To update, extract a newer zip. To remove the app, delete the folder. Your instances and worlds stay either way.

If you used the older installer, remove that Space Client with **Installed apps** in Windows Settings. Your instances and worlds stay, and the zip finds them.

Windows may warn about an unknown publisher because the app isn't signed.
On Mac or Linux, install Node.js 20+ and run `sh start.sh`.

## Signing in

You need to own the edition you play. For Java, the app asks you to sign in before you can start: its button opens the official Minecraft Launcher, you sign in there, and the app moves on by itself. It reads only your player name from the official launcher, never your password, email or sign-in tokens. Bedrock uses the sign-in inside the game.

## How Play works

Space Client sets up the version, loader and files, adds an instance to the official Minecraft Launcher and opens it. You press Play there. If the official launcher is already open, the app offers to close it first, because it only reads new instances when it starts. Your other launcher instances are not changed, and a backup is saved beside the file (`launcher_profiles.json.rocket-backup`).

### Starting the game instantly

The app can also sign players in itself and start Minecraft without the official launcher. Mojang only allows that for apps on its approved list, so the owner of Space Client has to apply once:

1. At portal.azure.com, open **App registrations**, choose **New registration**, and pick **Personal Microsoft accounts only**.
2. Under **Authentication**, turn on **Allow public client flows**.
3. Send the **Application (client) ID** to Mojang with the form in the Minecraft Help article "Java Edition Game Service API Review or Application Process".
4. Once approved, put the ID between the quotes in `src/app-id.js` and publish that version. Everyone who downloads it signs in inside the app, Play starts the game straight away, and skins change with one click.

To try an ID on one computer only, paste it in Settings instead. The sign-in is stored in `account.json` in Space Client's folder. Don't share that file.

## Instances

Your name and skin stand above your instances. The skin comes from Mojang by your player name. Click your name to change it.

Click an instance's picture, or **Edit** beside its name, to change its name and picture. **Change version** checks your mods and packs first, then moves the instance to the version you pick.

On Windows, **Put on desktop** in an instance's options makes an icon that opens Space Client and presses Play for that instance.

## Language

Space Client follows your computer's language if it is English, Arabic, Spanish, French, German or Portuguese. Pick another in **Settings**. Some details, error messages and the editors under Create stay in English.

## The icon by your name

Players who use Space Client have a small rocket by their name, above their head and in the player list. Only other Space Client players see it. It works in Fabric instances on Minecraft 26.1.2 to 26.4: Play adds a small mod and Fabric API for it. It uses a spare bit in the game's own skin settings, so nothing is sent to a Space Client server. Some servers may not pass it on.

Turn it off in **Settings** for every instance, or in the game under **Options, Skin Customization** for that instance. If you remove the mod, it stays removed.

## Background

In **Settings**, choose a photo or a color for the window. The photo stays on your computer.

## Skins

**Skins** keeps your Java skins. Add a PNG file of 64 by 64 pixels, or copy the skin of any player by name. **Wear** opens Mojang's skin page with the file ready to choose, or changes the skin at once when you are signed in inside the app.

## Servers

**Servers** lists public Java servers from Modrinth: the ones Modrinth App players joined most in the last two weeks, and the ones Modrinth users follow most. **Add** puts a server in an instance's multiplayer list, or installs the server's modpack if it needs one. The number of players online is what each server says about itself.

## Screenshots

**Screenshots** shows the pictures you take with F2 in every instance and in the official launcher. They stay on your computer.

## Orbs and emotes

Space Client is free, and so is everything in it. You get 500 orbs the first time you start the app and 50 for your first Play each day. Orbs unlock emotes, have no money value and can't be bought. Emotes are for Java and use the free Emotecraft mod, which the app adds for you. Press B in the game to use them. Other players need the mod to see them, and most servers need it too.

## Modrinth and CurseForge

Choose the site with the switch above the search box. Modrinth works straight away. CurseForge requires a free key per person: sign in at https://console.curseforge.com, copy your API key and paste it in Settings.

## Importing

**Import** finds instances from the Modrinth App, the CurseForge app, Prism, MultiMC, PolyMC, ATLauncher and the official launcher, and copies them. The originals are never changed. It also opens `.mrpack` files and CurseForge modpack `.zip` files.

## New Minecraft versions

An instance stays on its version until you change it with **Change version**. When a new version comes out you can stay where you are or try it in a new instance.

The version list comes from Mojang while you use the app, so new Java versions show up by themselves and the app tells you when one is out. Bedrock updates through the Microsoft Store.

## Bedrock

On Windows, the **Bedrock** page starts Minecraft for Windows, joins servers, and adds `.mcpack`, `.mcaddon` and `.mcworld` files. It warns you when a pack needs a newer Bedrock than you have. Bedrock has to be installed from the Microsoft Store, and it always uses the version installed there. Java mods, shaders and modpacks don't work in Bedrock.

## What it checks

| Type | How Space Client knows the version |
| --- | --- |
| Mods | The mod's own rules, plus its Modrinth listing |
| Resource packs | The format number in `pack.mcmeta`, plus Modrinth |
| Shaders | Modrinth only; shader files don't record a version |
| Modpacks | The pack's index; each pack gets its own instance |

## Limits

- The mod maker creates Fabric mods with recipes and commands. New blocks, mobs or items need Java code.
- CurseForge search needs your own free API key (see above). Some CurseForge authors only allow downloads from the website; the app links you there.
- Bedrock add-ons come from CurseForge or your own files. Modrinth has none.

## Files

Everything is in `%APPDATA%\SpaceClient`. Each instance's worlds are in `instances\<instance>\game\saves`. To remove Space Client, delete that folder, `%LOCALAPPDATA%\SpaceClient` and this one. **That also deletes worlds in Space Client instances.**

If you used the app when it was called Rocket Launcher, your files stay in `%APPDATA%\RocketLauncher`, and the app keeps using them there.

For developers: no dependencies. `npm test` runs the tests (needs a JDK).

## Home

**Home** has the big **LAUNCH GAME** button, the instance it starts, FPS Boost and the Space Mods profile. Switch instances with the name at the top left, on any page.

## FPS Boost

Pick **Off**, **High** or **Max** on Home. It works in Fabric instances and counts from the next start.

- Play adds free speed mods (Sodium, Lithium, FerriteCore, EntityCulling and ImmediatelyFast) if the instance doesn't have them, and turns on Sodium's own speed settings.
- On Minecraft 26.3 and 26.4, High and Max also draw less: you see less far, there are fewer particles and clouds, and far away animals, mobs, dropped items and chests are hidden. With Max, animals and mobs show from 32 blocks away.
- How many FPS you get depends on the computer, the world and your other mods. Turn it **Off** to get your own settings back.

## The start screen and Space Mods

Fabric instances on Minecraft 26.3 and 26.4 get the Space Client start screen and a menu with 79 small mods: FPS, armor, coordinates, crosshair and more. Every one has its own settings.

- Open the menu with **Space Mods** on the start screen or in the pause menu, or press **Right Shift** while you play.
- **Start screens:** the button with two arrows in the top corner switches between the start screens.
- **Background:** the picture button lets you pick a space scene, one of your photos, one of your worlds or a server, then zoom, move, dim or blur it. Pictures of your worlds and servers are taken while you play and stay on your computer.
- **Your character:** the person button puts it on the left or the right and picks an emote and an animation. Only you see it.
- **Joining a server** shows its name, address and picture.
- **Resource Packs** lists packs from modrinth.com that fit your Minecraft and that you don't have yet. Press **Add** to get one. **My packs** turns them on and off.
- **Move things** lets you drag what's on the screen.
- There are three profiles: Main, PvP and Building. Each keeps its own mods and places. Switch them in the menu, or on Home before you play.
- Want Minecraft's own start screen back? Turn off **Space Menu** in the menu.
- Some servers have rules about mods like Damage Indicator, Hitbox or Reach Display. Check the rules of the server you play on.

## The code

Space Client is open source under the MIT license, so anyone can read it, check it and change it: https://github.com/waskrazy/space-client

| Folder | What it is |
| --- | --- |
| `rocket-launcher` | The app. `src` does the work, `ui` is what you see, `test` has the tests |
| `menu-mod` | The start screen, Space Mods and the in-game part of FPS Boost |
| `icon-mod` | The rocket by your name |
| `download-page` | Makes the zip, the website and a Windows installer |

The zip holds the files of `rocket-launcher` as they are. The two `.jar` files in `mods` are built from `menu-mod` and `icon-mod`.

To build it yourself on Windows, with Node.js and a Java 25 JDK, and with Minecraft 26.1.2, 26.2, 26.3 and 26.4 started once with Fabric in the official launcher:

1. Set `JDK_BIN` to the JDK's `bin` folder.
2. Run `node icon-mod/build.js` and `node menu-mod/build.js`.
3. Run `node download-page/build.js`. For the installer too, install Inno Setup and set `NODE_DIR` to a folder with `node.exe` and `LICENSE` from nodejs.org.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
