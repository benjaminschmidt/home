import type { RecipeDto, RecipeIngredientDto } from "home-api";
import {
	getCustomIngredient,
	type NutrientField,
	nutrientFields,
} from "@/entities/ingredients/@x/recipes.ts";

type Nutrition = Partial<Record<NutrientField, number>>;

type RecipeNutrition = {
	nutrition: Nutrition;
	// Fields for which at least one ingredient has no known value, so that the sum is only a lower bound.
	incompleteFields: ReadonlySet<NutrientField>;
};

const getUnit = ({ unit, customUnitId, ingredient }: RecipeIngredientDto) =>
	unit ?? ingredient.customUnits.find(({ id }) => id === customUnitId)?.name;

const getRecipeIngredientNutrition = (
	recipeIngredient: RecipeIngredientDto,
): Nutrition => {
	const unit = getUnit(recipeIngredient);
	if (unit === undefined) return {};

	const errorContext: string[] = [];
	const nutrition = getCustomIngredient(
		recipeIngredient.ingredient,
		recipeIngredient.ingredientVariantId,
		recipeIngredient.amount,
		unit,
		errorContext,
	);

	// On errors, the values are those of the variant's own serving and not of the requested amount.
	return errorContext.length === 0 ? nutrition : {};
};

const getRecipeNutritionPerPortion = (recipe: RecipeDto): RecipeNutrition => {
	const nutrition: Nutrition = {};
	const incompleteFields = new Set<NutrientField>();

	for (const recipeIngredient of recipe.recipeIngredients) {
		const ingredientNutrition = getRecipeIngredientNutrition(recipeIngredient);

		for (const field of nutrientFields) {
			const value = ingredientNutrition[field];
			if (value === undefined) {
				incompleteFields.add(field);
			} else {
				nutrition[field] = (nutrition[field] ?? 0) + value / recipe.portions;
			}
		}
	}

	return { nutrition, incompleteFields };
};

export { getRecipeNutritionPerPortion };
