import type { RecipeIngredientDto } from "home-api";
import {
	findIngredientVariant,
	getIngredientServingDetail,
} from "@/entities/ingredients/@x/recipes.ts";

const findRecipeIngredientCustomUnit = ({
	customUnitId,
	ingredient,
}: RecipeIngredientDto) =>
	ingredient.customUnits.find(({ id }) => id === customUnitId);

const getRecipeIngredientUnit = (recipeIngredient: RecipeIngredientDto) =>
	recipeIngredient.unit ??
	findRecipeIngredientCustomUnit(recipeIngredient)?.name;

const getFormattedConvertedAmount = (
	recipeIngredient: RecipeIngredientDto,
	amount: number,
) => {
	if (recipeIngredient.unit !== undefined) return undefined;

	const { customUnitToConversionUnitFactor: factor, conversionUnit } =
		findRecipeIngredientCustomUnit(recipeIngredient) ?? {};
	if (factor === undefined || factor <= 0 || conversionUnit === undefined)
		return undefined;

	return getIngredientServingDetail({
		servingSize: amount * factor,
		unit: conversionUnit,
	}).value;
};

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
		// The total in the conversion unit, only for custom units with a known conversion.
		formattedConvertedAmount: getFormattedConvertedAmount(
			recipeIngredient,
			amount,
		),
		variantDescription: findIngredientVariant(
			recipeIngredient.ingredient.ingredientVariants,
			recipeIngredient.ingredientVariantId,
		)?.description,
	};
};

export { getRecipeIngredientDetail, getRecipeIngredientUnit };
