import type { RecipeIngredientDto } from "home-api";
import {
	findIngredientVariant,
	getIngredientServingDetail,
} from "@/entities/ingredients/@x/recipes.ts";

const getRecipeIngredientUnit = ({
	unit,
	customUnitId,
	ingredient,
}: RecipeIngredientDto) =>
	unit ?? ingredient.customUnits.find(({ id }) => id === customUnitId)?.name;

const getRecipeIngredientDetail = (
	recipeIngredient: RecipeIngredientDto,
	scale: number,
) => {
	const amount = recipeIngredient.amount * scale;
	const unit = getRecipeIngredientUnit(recipeIngredient);

	return {
		amount,
		unit,
		formattedAmount: getIngredientServingDetail({ servingSize: amount, unit })
			.value,
		variantDescription: findIngredientVariant(
			recipeIngredient.ingredient.ingredientVariants,
			recipeIngredient.ingredientVariantId,
		)?.description,
	};
};

export { getRecipeIngredientDetail, getRecipeIngredientUnit };
