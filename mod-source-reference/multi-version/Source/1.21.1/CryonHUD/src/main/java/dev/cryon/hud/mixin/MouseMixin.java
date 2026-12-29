package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.Mouse;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.lwjgl.glfw.GLFW;
@Mixin(Mouse.class)
public class MouseMixin {
    @Inject(method="onMouseButton",at=@At("HEAD"))
    private void cryonClick(long window,int button,int action,int mods,CallbackInfo ci){if(action==GLFW.GLFW_PRESS&&MinecraftClient.getInstance().currentScreen==null)CryonHudClient.STATS.click(button,System.currentTimeMillis());}
}
