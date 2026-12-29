package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.network.message.MessageHandler;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(MessageHandler.class)
public abstract class GameMessageHook {
 @Inject(method="onGameMessage",at=@At("TAIL"))
 private void cryonGame(Text message,boolean overlay,CallbackInfo ci){if(!overlay)CryonHudClient.incoming(message.getString());}
}
