package dev.cryon.menu;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.text.Text;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class CryonMenuClient implements ClientModInitializer {
    private static final Logger LOG = LoggerFactory.getLogger("CryonMenu");
    private static final MenuPreference PREF = new MenuPreference(
        FabricLoader.getInstance().getConfigDir().resolve("cryonmenu.properties"));

    @Override public void onInitializeClient() {
        try { PREF.load(); }
        catch (Exception e) { LOG.warn("Unable to read menu preference; using default.", e); }
    }
    public static void onTitle(MinecraftClient client, net.minecraft.client.gui.screen.Screen screen, int width, int height) {
        if (screen.getClass() == TitleScreen.class && !client.isDemo() && !PREF.custom()) {
            TitleLayout layout=TitleLayout.of(width,height);
            ((dev.cryon.menu.mixin.ScreenAccess)screen).cryonMenuAdd(new MenuIconButton(layout.margin(),layout.top(),layout.icon(),layout.iconContent(),MenuIcon.SWITCH,
                Text.literal("Switch to Cryon menu"), () -> switchTo(client, true)));
        }
    }
    public static void tick(MinecraftClient client) {
        if (PREF.custom() && !client.isDemo() && client.currentScreen != null
                && client.currentScreen.getClass() == TitleScreen.class) {
            client.setScreen(new CryonTitleScreen());
        }
    }
    public static boolean customMenuEnabled() { return PREF.custom(); }
    static void switchTo(MinecraftClient client, boolean custom) {
        try { PREF.set(custom); }
        catch (Exception e) { LOG.warn("Could not persist menu preference.", e); }
        client.setScreen(custom ? new CryonTitleScreen() : new TitleScreen(false));
    }
}
