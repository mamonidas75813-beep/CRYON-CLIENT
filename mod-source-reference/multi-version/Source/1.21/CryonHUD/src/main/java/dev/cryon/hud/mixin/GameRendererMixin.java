package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import dev.cryon.hud.core.Module;
import net.minecraft.client.render.Camera;
import net.minecraft.client.render.GameRenderer;
import net.minecraft.client.util.math.MatrixStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
@Mixin(GameRenderer.class)
public class GameRendererMixin {
    @Inject(method="getFov",at=@At("RETURN"),cancellable=true)
    private void cryonZoom(Camera camera,float tickDelta,boolean changingFov,CallbackInfoReturnable<Double> cir){
        if(changingFov&&CryonHudClient.zooming())cir.setReturnValue(Math.min(cir.getReturnValue(),(double)CryonHudClient.CFG.zoomFov));
    }
    @Inject(method="tiltViewWhenHurt",at=@At("HEAD"),cancellable=true)
    private void cryonHurt(MatrixStack matrices,float tickDelta,CallbackInfo ci){if(CryonHudClient.on(Module.HURT))ci.cancel();}
}
