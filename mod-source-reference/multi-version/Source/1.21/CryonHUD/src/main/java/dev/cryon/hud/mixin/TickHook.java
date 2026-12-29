package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.MinecraftClient;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(MinecraftClient.class)
public abstract class TickHook {
 @Inject(method="tick",at=@At("TAIL"))
 private void cryonTick(CallbackInfo ci) { CryonHudClient.tick((MinecraftClient)(Object)this); }
}
