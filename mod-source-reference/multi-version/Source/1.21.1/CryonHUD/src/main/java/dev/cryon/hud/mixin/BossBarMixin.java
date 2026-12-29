package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import dev.cryon.hud.core.Module;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.BossBarHud;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(BossBarHud.class)
public class BossBarMixin {
    @Inject(method="render",at=@At("HEAD"),cancellable=true)
    private void cryonHide(DrawContext ctx,CallbackInfo ci){if(CryonHudClient.on(Module.BOSS))ci.cancel();}
}
