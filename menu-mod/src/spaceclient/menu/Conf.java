package spaceclient.menu;

import java.io.*;
import java.nio.file.*;
import java.util.*;

/** What the player chose. One file per profile, and one for things all profiles share. */
public final class Conf {
    public static final String[] PROFILES = {"Main", "PvP", "Building"};
    private static final Path DIR = Path.of("config");
    private static final Properties shared = read("space-client-menu.properties");
    private static int profile = Math.clamp(num(shared.getProperty("profile"), 0), 0, PROFILES.length - 1);
    private static Properties mods = read(file(profile));
    /** Goes up with every change, so others know when to look again. */ static int rev;
    private Conf() { }

    private static String file(int n) { return "space-client-mods-" + (n + 1) + ".properties"; }
    private static Properties read(String n) {
        Properties p = new Properties();
        try (Reader r = Files.newBufferedReader(DIR.resolve(n))) { p.load(r); } catch (IOException | IllegalArgumentException e) { /* first start, or a damaged file: use the defaults */ }
        return p;
    }
    private static void write(String n, Properties p) {
        try {
            Files.createDirectories(DIR); Path t = DIR.resolve(n + ".new");
            try (Writer w = Files.newBufferedWriter(t)) { p.store(w, null); }
            Files.move(t, DIR.resolve(n), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) { System.err.println("Space Client: could not save " + n + ": " + e); }
    }
    static int num(String s, int d) { try { return Integer.parseInt(s); } catch (NumberFormatException e) { return d; } }

    public static int profile() { return profile; }
    public static void profile(int n) { profile = n; rev++; share("profile", String.valueOf(n)); mods = read(file(n)); rev++; }
    public static String shared(String k, String d) { return shared.getProperty(k, d); }
    public static void share(String k, String v) { rev++; shared.setProperty(k, v); write("space-client-menu.properties", shared); }
    public static String get(String k) { return mods.getProperty(k); }
    public static int get(String k, int d) { return num(mods.getProperty(k), d); }
    public static void set(String k, String v) { rev++; if (v == null) mods.remove(k); else mods.setProperty(k, v); write(file(profile), mods); }
}
