package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import java.util.Arrays;
import net.minecraft.client.option.GameOptions;
import net.minecraft.client.option.KeyBinding;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(GameOptions.class)
public abstract class OptionsHook {
 @Shadow @Final @Mutable public KeyBinding[] allKeys;
 @Unique private boolean cryonKeysAdded;
 @Inject(method="load",at=@At("HEAD"))
 private void cryonRegisterKeys(CallbackInfo ci){
  if(cryonKeysAdded||CryonHudClient.menu==null)return;
  KeyCategoryAccess.cryonCategories().putIfAbsent("key.categories.cryonhud",100);
  KeyBinding[] keys=CryonHudClient.keys(),old=allKeys;
  allKeys=Arrays.copyOf(old,old.length+keys.length);
  System.arraycopy(keys,0,allKeys,old.length,keys.length);
  cryonKeysAdded=true;
 }
}
