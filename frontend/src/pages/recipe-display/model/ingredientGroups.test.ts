import { describe, expect, test } from "vitest";
import { groupRecipeIngredients } from "@/pages/recipe-display/model/ingredientGroups.ts";
import { recipeIngredientFactory } from "@/shared/testing";

describe("groupRecipeIngredients", () => {
	test("returns no groups without ingredients", () => {
		expect(groupRecipeIngredients([])).toEqual([]);
	});

	test("keeps the order and starts with the ungrouped ingredients", () => {
		// given
		const salt = recipeIngredientFactory.build();
		const flour = recipeIngredientFactory.build({ groupName: "Dough" });
		const milk = recipeIngredientFactory.build({ groupName: "Dough" });
		const sugar = recipeIngredientFactory.build({ groupName: "Icing" });

		// then
		expect(groupRecipeIngredients([salt, flour, milk, sugar])).toEqual([
			{ name: undefined, recipeIngredients: [salt] },
			{ name: "Dough", recipeIngredients: [flour, milk] },
			{ name: "Icing", recipeIngredients: [sugar] },
		]);
	});
});
