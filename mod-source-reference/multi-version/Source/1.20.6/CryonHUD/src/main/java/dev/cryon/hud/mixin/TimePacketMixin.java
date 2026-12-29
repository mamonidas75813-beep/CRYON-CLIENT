package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.network.ClientPlayNetworkHandler;
import net.minecraft.network.packet.s2c.play.WorldTimeUpdateS2CPacket;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(ClientPlayNetworkHandler.class)
public class TimePacketMixin {
    @Inject(method="onWorldTimeUpdate",at=@At("TAIL"))
    private void cryonTime(WorldTimeUpdateS2CPacket packet,CallbackInfo ci){CryonHudClient.STATS.timePacket(System.currentTimeMillis());}
}
