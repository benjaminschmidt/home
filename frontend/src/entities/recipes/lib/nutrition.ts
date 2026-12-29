import type { RecipeIngredientDto, SubRecipeDto } from "home-api";
import {
	getCustomIngredient,
	type NutrientField,
	nutrientFields,
} from "@/entities/ingredients/@x/recipes.ts";
import {
	getRecipeIngredientUnit,
	getRecipeLine,
	type IngredientLine,
} from "@/entities/recipes/lib/recipeIngredient.ts";

type Nutrition = Partial<Record<NutrientField, number>>;

type RecipeNutrition = {
	nutrition: Nutrition;
	// Fields for which at least one ingredient has no known value, so that the sum is only a lower bound.
	incompleteFields: ReadonlySet<NutrientField>;
};

const getRecipeIngredientNutrition = (
	recipeIngredient: IngredientLine,
): Nutrition => {
	const unit = getRecipeIngredientUnit(recipeIngredient);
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

const getRecipeLineNutrition = (
	recipeIngredient: RecipeIngredientDto,
): RecipeNutrition => {
	const line = getRecipeLine(recipeIngredient);
	if (line.type === "ingredient")
		return {
			nutrition: getRecipeIngredientNutrition(line),
			incompleteFields: new Set(),
		};

	const perPortion = getRecipeNutritionPerPortion(line.subRecipe);
	const nutrition: Nutrition = {};
	for (const field of nutrientFields) {
		const value = perPortion.nutrition[field];
		if (value !== undefined) nutrition[field] = value * line.amount;
	}

	return { nutrition, incompleteFields: perPortion.incompleteFields };
};

const getRecipeNutritionPerPortion = (
	recipe: Pick<SubRecipeDto, "portions" | "recipeIngredients">,
): RecipeNutrition => {
	const nutrition: Nutrition = {};
	const incompleteFields = new Set<NutrientField>();

	for (const recipeIngredient of recipe.recipeIngredients) {
		const line = getRecipeLineNutrition(recipeIngredient);

		for (const field of nutrientFields) {
			const value = line.nutrition[field];
			if (value === undefined || line.incompleteFields.has(field)) {
				incompleteFields.add(field);
			}
			if (value !== undefined) {
				nutrition[field] = (nutrition[field] ?? 0) + value / recipe.portions;
			}
		}
	}

	return { nutrition, incompleteFields };
};

export { getRecipeNutritionPerPortion };
