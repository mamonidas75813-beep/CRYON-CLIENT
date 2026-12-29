package dev.cryon.menu.mixin;
import dev.cryon.menu.CryonMenuClient;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(TitleScreen.class)
public abstract class TitleHook {
 @Inject(method="init",at=@At("TAIL"))
 private void cryonTitle(CallbackInfo ci) {
  TitleScreen self=(TitleScreen)(Object)this;
  CryonMenuClient.onTitle(MinecraftClient.getInstance(),self,self.width,self.height);
 }
}
