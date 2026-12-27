# Rocket Launcher

A launcher for Minecraft: Java Edition. Pick any version, add mods, resource packs, shaders and modpacks, and get told when something is made for a different version.

## Start it (Windows)

1. Right-click the zip and choose **Extract All**.
2. Open the folder and double-click **Start Rocket Launcher**.

If you don't have Node.js 22.13 or newer, the first start downloads it (about 80 MB) from nodejs.org and checks it. Windows may warn about an unknown publisher because the app isn't signed.
On Mac or Linux, install Node.js 20+ and run `sh start.sh`.

You need to own Minecraft: Java Edition, and to have opened the official Minecraft Launcher and signed in once.

## How Play works

By default Rocket Launcher sets up the version, loader and files, adds a profile to the official Minecraft Launcher and opens it. You press Play there. Close the official launcher before pressing Play in Rocket Launcher, because it only reads new profiles when it starts. Your other launcher profiles are not changed, and a backup is saved beside the file (`launcher_profiles.json.rocket-backup`).

### Optional: start the game directly

Mojang only lets approved apps sign in to Minecraft, so this needs an ID of your own:

1. At portal.azure.com, open **App registrations**, choose **New registration**, and pick **Personal Microsoft accounts only**.
2. Under **Authentication**, turn on **Allow public client flows**.
3. Ask Mojang to approve the app ID with their form (linked from Minecraft Help, "Java Edition Game Service API").
4. Once approved, paste the **Application (client) ID** in Rocket Launcher's Settings, sign in, and switch to **Directly from Rocket Launcher**.

Your sign-in is stored in `account.json` in Rocket Launcher's folder. Don't share that file.

## Modrinth and CurseForge

Choose the site with the switch above the search box. Modrinth works straight away. CurseForge requires a free key per person: sign in at https://console.curseforge.com, copy your API key and paste it in Settings.

## Importing

**Import** finds instances from the Modrinth App, the CurseForge app, Prism, MultiMC, PolyMC, ATLauncher and the official launcher, and copies them. The originals are never changed. It also opens `.mrpack` files and CurseForge modpack `.zip` files.

## New Minecraft versions

The version list comes from Mojang while you use the app, so new Java versions show up by themselves and the app tells you when one is out. Bedrock updates through the Microsoft Store.

## Bedrock

On Windows, the **Bedrock** page starts Minecraft for Windows, joins servers, and adds `.mcpack`, `.mcaddon` and `.mcworld` files. It warns you when a pack needs a newer Bedrock than you have. Bedrock has to be installed from the Microsoft Store, and it always uses the version installed there. Java mods, shaders and modpacks don't work in Bedrock.

## What it checks

| Type | How Rocket Launcher knows the version |
| --- | --- |
| Mods | The mod's own rules, plus its Modrinth listing |
| Resource packs | The format number in `pack.mcmeta`, plus Modrinth |
| Shaders | Modrinth only; shader files don't record a version |
| Modpacks | The pack's index; each pack gets its own profile |

## Limits

- The mod maker creates Fabric mods with recipes and commands. New blocks, mobs or items need Java code.
- CurseForge search needs your own free API key (see above). Some CurseForge authors only allow downloads from the website; the app links you there.
- Bedrock add-ons come from CurseForge or your own files. Modrinth has none.

## Files

Everything is in `%APPDATA%\RocketLauncher`. Each profile's worlds are in `instances\<profile>\game\saves`. To remove Rocket Launcher, delete that folder, `%LOCALAPPDATA%\RocketLauncher` and this one. **That also deletes worlds in Rocket Launcher profiles.**

For developers: no dependencies. `npm test` runs the tests (needs a JDK).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
