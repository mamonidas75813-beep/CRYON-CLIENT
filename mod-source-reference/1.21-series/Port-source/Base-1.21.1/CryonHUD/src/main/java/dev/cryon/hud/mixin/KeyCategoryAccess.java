package dev.cryon.hud.mixin;
import java.util.Map;
import net.minecraft.client.option.KeyBinding;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(KeyBinding.class)
public interface KeyCategoryAccess {
 @Accessor("CATEGORY_ORDER_MAP") static Map<String,Integer> cryonCategories(){throw new AssertionError();}
}
