package dev.cryon.menu.mixin;

import dev.cryon.menu.CryonMenuClient;
import net.minecraft.client.gui.screen.Screen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Screen.class)
abstract class ScreenBlurMixin {
    @Inject(method="applyBlur", at=@At("HEAD"), cancellable=true)
    private void cryonmenu$skipMenuBlur(float delta, CallbackInfo ci) {
        // No permanent changes to Minecraft graphics settings. Vanilla switch restores normal blur.
        if (CryonMenuClient.customMenuEnabled()) ci.cancel();
    }
}
