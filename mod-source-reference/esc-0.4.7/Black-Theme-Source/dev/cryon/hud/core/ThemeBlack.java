package dev.cryon.hud.core;
/** Migrate the previous navy default, leaving other selected colors unchanged. */
public final class ThemeBlack {
    private ThemeBlack() {}
    public static int migrateBackground(int rgb) {
        return rgb == 0x101c2a ? 0x000000 : rgb;
    }
}
