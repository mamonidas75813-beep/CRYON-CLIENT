package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import net.minecraft.client.network.ClientPlayerInteractionManager;
import net.minecraft.entity.Entity;
import net.minecraft.entity.player.PlayerEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(ClientPlayerInteractionManager.class)
public abstract class AttackHook {
 @Inject(method="attackEntity",at=@At("HEAD"))
 private void cryonAttack(PlayerEntity player,Entity target,CallbackInfo ci){if(!player.isSpectator())CryonHudClient.STATS.attack(System.currentTimeMillis());}
}
