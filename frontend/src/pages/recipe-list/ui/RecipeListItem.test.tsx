import { render, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { RecipeListItem } from "@/pages/recipe-list/ui/RecipeListItem.tsx";
import {
	ingredientFactory,
	ingredientVariantFactory,
	recipeFactory,
	recipeIngredientFactory,
} from "@/shared/testing";

vi.mock("@tanstack/react-router", () => ({
	createLink: (Comp: ReactNode) => Comp,
}));

describe("RecipeListItem", () => {
	test("renders name, portions and nutrition per portion", () => {
		// given
		const buildRecipeIngredient = (calories?: number, protein?: number) =>
			recipeIngredientFactory.build({
				amount: 200,
				unit: "GRAM",
				ingredient: ingredientFactory.build({
					ingredientVariants: [
						ingredientVariantFactory.build({
							servingSize: 100,
							unit: "GRAM",
							calories,
							protein,
						}),
					],
				}),
			});
		const recipe = recipeFactory.build({
			name: "Pancakes",
			portions: 4,
			labels: ["Breakfast"],
			recipeIngredients: [
				buildRecipeIngredient(300, 10),
				buildRecipeIngredient(undefined, 2),
			],
		});

		// when
		const { container } = render(<RecipeListItem recipe={recipe} />);

		// then
		expect(container.textContent).toContain("Pancakes");
		expect(container.textContent).toContain("Portions4");
		expect(container.textContent).toContain("Breakfast");
		expect(container.textContent).toContain("Calories≥ 150 kcal");
		expect(container.textContent).toContain("Protein6 g");
		expect(container.textContent).toContain("Sugar—");
	});

	test.each([true, false])(
		"shows a star only for favorites: %s",
		(favorite) => {
			// when
			const { container } = render(
				<RecipeListItem recipe={recipeFactory.build({ favorite })} />,
			);

			// then
			expect(within(container).queryAllByTitle("Favorite")).toHaveLength(
				favorite ? 1 : 0,
			);
		},
	);
});
