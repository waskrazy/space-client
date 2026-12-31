package spaceclient.menu;

import java.util.function.*;

/** One setting of a mod: a list of choices, or a key. */
public record Opt(String label, String[] values, IntSupplier get, IntConsumer set, String key, int keyDefault, String keyName) {
    static Opt pick(String id, String label, int def, String... v) {
        String k = id + "." + label.replace(' ', '_');
        return new Opt(label, v, () -> Math.clamp(Conf.get(k, def), 0, v.length - 1), n -> Conf.set(k, String.valueOf(n)), null, 0, null);
    }
    static Opt live(String label, String[] v, IntSupplier g, IntConsumer s) { return new Opt(label, v, g, s, null, 0, null); }
    static Opt key(String k, String label, int def, String name) { return new Opt(label, null, null, null, k, def, name); }
    /** A row that opens something. */
    static Opt go(String label, String word, Runnable r) { return live(label, new String[]{word}, () -> 0, n -> r.run()); }
    int code() { return Conf.num(Conf.shared("key." + key, ""), keyDefault); }
    String shown() { return key == null ? values[get.getAsInt()] : Conf.shared("keyname." + key, keyName == null ? Page.say("none") : keyName); }
    void bind(int code, String name) { Conf.share("key." + key, String.valueOf(code)); Conf.share("keyname." + key, name); }
}
