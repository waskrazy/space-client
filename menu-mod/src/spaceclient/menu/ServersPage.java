package spaceclient.menu;

import com.google.gson.*;
import java.nio.file.*;
import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.*;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.network.chat.Component;

/** Servers the Space Client app recommends. The app writes the list before the game starts. */
public class ServersPage extends Page {
    record Entry(String name, String address, String text) { }
    private final List<Entry> list = new ArrayList<>(); private final List<Btn> shown = new ArrayList<>(); private int row, rows, x0, w;
    public ServersPage(Screen back) {
        super(back, Component.literal("Servers"));
        try {
            for (JsonElement e : JsonParser.parseString(Files.readString(Path.of("config/space-client-servers.json"))).getAsJsonArray()) {
                JsonObject o = e.getAsJsonObject(); String a = o.get("address").getAsString(); if (ServerAddress.isValidAddress(a)) list.add(new Entry(o.get("name").getAsString(), a, o.get("text").getAsString()));
            }
        } catch (Exception e) { /* no list yet */ }
    }
    @Override protected void init() { w = Math.min(width - 24, 340); x0 = (width - w) / 2; rows = Math.max(1, (height - 72) / 34); shown.clear(); addRenderableWidget(new Btn(width / 2 - 60, height - 26, 120, 18, say("done"), Btn::plain, this::onClose)); fill(); }
    private void fill() {
        for (Btn b : shown) removeWidget(b); shown.clear(); row = Math.clamp(row, 0, Math.max(0, list.size() - rows));
        for (int i = row; i < Math.min(list.size(), row + rows); i++) {
            Entry e = list.get(i); Btn b = new Btn(x0 + w - 56, 43 + (i - row) * 34, 50, 16, say("join"), (g, k, hot) -> { Draw.round(g, k.getX(), k.getY(), 50, 16, hot ? Draw.mix(Draw.GREEN, 0xFFFFFFFF, .15f) : Draw.GREEN); Draw.mid(g, k.label(), k.getX() + 25, k.getY() + 4, Draw.WHITE); },
                () -> ConnectScreen.startConnecting(this, minecraft, ServerAddress.parseString(e.address), new ServerData(e.name, e.address, ServerData.Type.OTHER), false, null));
            shown.add(b); addRenderableWidget(b);
        }
    }
    @Override protected void under(GuiGraphicsExtractor g, int mx, int my) {
        Draw.round(g, x0 - 8, 4, w + 16, height - 8, Draw.PANEL); Draw.mid(g, say("servers"), width / 2, 16, Draw.WHITE);
        if (list.isEmpty()) { int y = 60; for (var l : font.split(Component.literal(say("noservers")), w - 20)) { g.text(font, l, x0 + 10, y, Draw.SOFT, false); y += 11; } }
        for (int i = row; i < Math.min(list.size(), row + rows); i++) { Entry e = list.get(i); int y = 36 + (i - row) * 34; Draw.round(g, x0, y, w, 30, Draw.CARD); Draw.text(g, Draw.fit(e.name, w - 70), x0 + 7, y + 5, Draw.WHITE); g.text(font, Draw.fit(e.text.isEmpty() ? e.address : e.text, w - 70), x0 + 7, y + 17, Draw.SOFT, false); }
    }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { if (v != 0) { row += v > 0 ? -1 : 1; fill(); } return true; }
}
