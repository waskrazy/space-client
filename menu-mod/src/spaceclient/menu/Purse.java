package spaceclient.menu;

import com.google.gson.*;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

/** The player's orbs and looks. It is the same file the Space Client app uses, so both always agree. Orbs can't be bought with money. */
public final class Purse {
    private static JsonObject now; private static long read = -1;
    private Purse() { }
    private static Path file() { String p = System.getProperty("spaceclient.orbs", Conf.shared("orbs.file", "")); try { return p.isEmpty() ? null : Path.of(p); } catch (InvalidPathException e) { return null; } }
    private static JsonObject load() {
        Path f = file(); if (f == null) return null;
        try { long t = Files.getLastModifiedTime(f).toMillis(); if (now == null || t != read) { JsonObject j = JsonParser.parseString(Files.readString(f)).getAsJsonObject(); if (!j.has("orbs") || !j.has("owned")) return null; now = j; read = t; } return now; }
        catch (IOException | RuntimeException e) { return null; }
    }
    /** False when the game was started without the app, so there is no wallet yet. */
    public static boolean ready() { return load() != null; }
    public static int orbs() { JsonObject j = load(); return j == null ? 0 : j.get("orbs").getAsInt(); }
    public static boolean owns(String id) { JsonObject j = load(); if (j != null) for (JsonElement e : j.getAsJsonArray("owned")) if (e.getAsString().equals(id)) return true; return false; }
    public static String wears(String kind) { JsonObject j = load(); JsonElement w = j == null ? null : j.get("wear"); w = w == null || !w.isJsonObject() ? null : w.getAsJsonObject().get(kind); return w == null || !w.isJsonPrimitive() ? "" : w.getAsString(); }
    public static boolean buy(String id, int price) {
        read = -1; JsonObject j = load(); if (j == null || owns(id) || orbs() < price) return false;
        j.addProperty("orbs", orbs() - price); j.getAsJsonArray("owned").add(id); return save(j);
    }
    /** An empty id takes it off. */
    public static void wear(String kind, String id) {
        read = -1; JsonObject j = load(); if (j == null || !id.isEmpty() && !owns(id)) return;
        if (!j.has("wear") || !j.get("wear").isJsonObject()) j.add("wear", new JsonObject()); j.getAsJsonObject("wear").addProperty(kind, id); save(j);
    }
    private static boolean save(JsonObject j) {
        Path f = file(), t = f.resolveSibling(f.getFileName() + ".game");
        try { Files.writeString(t, new GsonBuilder().setPrettyPrinting().create().toJson(j)); Files.move(t, f, StandardCopyOption.REPLACE_EXISTING); read = Files.getLastModifiedTime(f).toMillis(); return true; }
        catch (IOException e) { read = -1; now = null; System.err.println("Space Client: could not save your orbs: " + e); return false; }
    }
}