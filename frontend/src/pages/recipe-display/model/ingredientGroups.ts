import type { RecipeIngredientDto } from "home-api";

type IngredientGroup = {
	// Not set for the ingredients before the first group.
	name?: string;
	recipeIngredients: RecipeIngredientDto[];
};

const groupRecipeIngredients = (
	recipeIngredients: RecipeIngredientDto[],
): IngredientGroup[] => {
	const groups: IngredientGroup[] = [];

	for (const recipeIngredient of recipeIngredients) {
		const currentGroup = groups.at(-1);
		if (
			currentGroup !== undefined &&
			currentGroup.name === recipeIngredient.groupName
		) {
			currentGroup.recipeIngredients.push(recipeIngredient);
		} else {
			groups.push({
				name: recipeIngredient.groupName,
				recipeIngredients: [recipeIngredient],
			});
		}
	}

	return groups;
};

export { groupRecipeIngredients };
