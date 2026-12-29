import type { RecipeIngredientDto, SubRecipeDto } from "home-api";
import {
	findIngredientVariant,
	getIngredientServingDetail,
} from "@/entities/ingredients/@x/recipes.ts";

type IngredientLine = RecipeIngredientDto &
	Required<Pick<RecipeIngredientDto, "ingredient" | "ingredientVariantId">>;

type SubRecipeLine = {
	// The number of portions of the sub-recipe.
	amount: number;
	subRecipe: SubRecipeDto;
};

type RecipeLine =
	| ({ type: "ingredient" } & IngredientLine)
	| ({ type: "subRecipe" } & SubRecipeLine);

// The API guarantees that a recipe ingredient is either an ingredient or a sub-recipe, but cannot express it as a type.
const getRecipeLine = (recipeIngredient: RecipeIngredientDto): RecipeLine => {
	const { amount, ingredient, ingredientVariantId, subRecipe } =
		recipeIngredient;

	if (subRecipe !== undefined) return { type: "subRecipe", amount, subRecipe };
	if (ingredient !== undefined && ingredientVariantId !== undefined)
		return {
			...recipeIngredient,
			type: "ingredient",
			ingredient,
			ingredientVariantId,
		};

	throw new Error("Recipe ingredient has neither ingredient nor sub-recipe");
};

const findRecipeIngredientCustomUnit = ({
	customUnitId,
	ingredient,
}: IngredientLine) =>
	ingredient.customUnits.find(({ id }) => id === customUnitId);

const getRecipeIngredientUnit = (recipeIngredient: IngredientLine) =>
	recipeIngredient.unit ??
	findRecipeIngredientCustomUnit(recipeIngredient)?.name;

const getFormattedConvertedAmount = (
	recipeIngredient: IngredientLine,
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
	recipeIngredient: IngredientLine,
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

const getSubRecipeDetail = ({ amount }: SubRecipeLine, scale: number) => {
	const portions = amount * scale;
	const { value } = getIngredientServingDetail({ servingSize: portions });

	return {
		portions,
		formattedAmount: `${value} ${value === "1" ? "portion" : "portions"}`,
	};
};

const containsRecipe = (
	{ id, recipeIngredients }: Pick<SubRecipeDto, "id" | "recipeIngredients">,
	recipeId: string,
): boolean =>
	id === recipeId ||
	recipeIngredients.some(
		({ subRecipe }) =>
			subRecipe !== undefined && containsRecipe(subRecipe, recipeId),
	);

export type { IngredientLine };
export {
	containsRecipe,
	getRecipeIngredientDetail,
	getRecipeIngredientUnit,
	getRecipeLine,
	getSubRecipeDetail,
};
