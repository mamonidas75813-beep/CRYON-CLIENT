package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.MinecraftClient;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(MinecraftClient.class)
public class FrameLimitMixin {
    @Inject(method="getFramerateLimit",at=@At("RETURN"),cancellable=true)
    private void cryonBackgroundCap(CallbackInfoReturnable<Integer> cir){
        if(CryonHudClient.CFG.limitUnfocused&&!MinecraftClient.getInstance().isWindowFocused())cir.setReturnValue(Math.min(cir.getReturnValue(),CryonHudClient.CFG.unfocusedFps));
    }
}
