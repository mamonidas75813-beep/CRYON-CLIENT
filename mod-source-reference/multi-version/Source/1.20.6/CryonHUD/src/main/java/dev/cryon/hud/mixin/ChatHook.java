package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.network.message.MessageHandler;
import net.minecraft.network.message.MessageType;
import net.minecraft.network.message.SignedMessage;
import net.minecraft.text.Text;
import com.mojang.authlib.GameProfile;
import java.time.Instant;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(MessageHandler.class)
public abstract class ChatHook {
 @Inject(method="processChatMessageInternal",at=@At("RETURN"))
 private void cryonChat(MessageType.Parameters params,SignedMessage signed,Text message,GameProfile sender,boolean onlySecure,Instant time,CallbackInfoReturnable<Boolean> cir){if(cir.getReturnValueZ())CryonHudClient.incoming(message.getString());}
}
