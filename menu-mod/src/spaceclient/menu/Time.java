package spaceclient.menu;

import java.io.IOException;
import java.nio.file.*;
import net.minecraft.client.Minecraft;

/** How long this instance was played. The app reads the file to show it there too. */
public final class Time {
    private static final Path FILE = Path.of("config", "space-client-playtime.txt");
    private static long total = read(), here, last, saved;
    private Time() { }
    private static long read() { try { return Math.max(0, Long.parseLong(Files.readString(FILE).trim())) * 1_000_000_000L; } catch (IOException | NumberFormatException e) { return 0; } }
    /** Called once for every picture. Only time inside a world or server counts. */
    public static void pulse() {
        long t = System.nanoTime(), d = t - last; last = t; if (Minecraft.getInstance().player == null) { if (here > 0) { here = 0; save(t); } return; }
        if (d > 0 && d < 5_000_000_000L) { here += d; total += d; } if (t - saved > 60_000_000_000L) save(t);
    }
    private static void save(long t) { saved = t; long s = total / 1_000_000_000L; Work.POOL.execute(() -> { try { Files.createDirectories(FILE.getParent()); Files.writeString(FILE, String.valueOf(s)); } catch (IOException e) { /* the next minute tries again */ } }); }
    public static long seconds() { return total / 1_000_000_000L; }
    static String now() { long m = here / 60_000_000_000L; return m < 60 ? m + " min" : m / 60 + " h " + m % 60 + " min"; }
}
