package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.render.*;
import net.minecraft.client.util.math.MatrixStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(WorldRenderer.class)
public abstract class WorldHook {
 @Inject(method="renderChunkDebugInfo",at=@At("HEAD"))
 private void cryonWorld(MatrixStack matrices,VertexConsumerProvider consumers,Camera camera,CallbackInfo ci){CryonHudClient.renderWorld(matrices,consumers,camera);}
}
