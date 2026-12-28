import type { RecipeDto } from "home-api";
import { getIngredientNutritionDetailArray } from "@/entities/ingredients/@x/recipes.ts";
import { getRecipeNutritionPerPortion } from "@/entities/recipes/lib/nutrition.ts";

const getRecipeNutritionDetailArray = (recipe: RecipeDto) => {
	const { nutrition, incompleteFields } = getRecipeNutritionPerPortion(recipe);

	return getIngredientNutritionDetailArray(nutrition, incompleteFields);
};

export { getRecipeNutritionDetailArray };
