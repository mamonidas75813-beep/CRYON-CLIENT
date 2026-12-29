package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.InGameHud;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(InGameHud.class)
public abstract class NativeHudHook {
 @Inject(method="render",at=@At("TAIL"))
 private void cryonRender(DrawContext c,float delta,CallbackInfo ci){CryonHudClient.renderHud(c,delta);}
}
