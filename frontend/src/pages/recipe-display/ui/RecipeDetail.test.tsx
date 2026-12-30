import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RecipeDetail } from "@/pages/recipe-display/ui/RecipeDetail.tsx";
import { downloadJson } from "@/shared/lib/downloadJson.ts";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeFactory,
	recipeIngredientFactory,
	subRecipeFactory,
} from "@/shared/testing";

vi.mock("@/shared/lib/downloadJson.ts", () => ({ downloadJson: vi.fn() }));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

const renderWithRouter = async (ui: ReactNode) => {
	const router = createRouter({
		routeTree: createRootRoute({ component: () => ui }),
		history: createMemoryHistory(),
	});
	const result = render(<RouterProvider router={router} />);
	await act(() => router.load());
	return result;
};

const flourVariant = ingredientVariantFactory.build({
	description: "Whole grain",
	servingSize: 100,
	unit: "GRAM",
	calories: 300,
});
const flour = ingredientFactory.build({
	name: "Flour",
	ingredientVariants: [flourVariant],
});
const recipe = recipeFactory.build({
	name: "Pancakes",
	portions: 4,
	labels: ["Breakfast", "Quick"],
	recipeIngredients: [
		recipeIngredientFactory.build({
			amount: 200,
			unit: "GRAM",
			ingredientVariantId: flourVariant.id,
			ingredient: flour,
		}),
		recipeIngredientFactory.build({
			amount: 3,
			customUnitId: "unknown-id",
			ingredient: ingredientFactory.build({ name: "Milk" }),
		}),
	],
	recipeInstructions: [
		{ instruction: "Mix everything." },
		{ instruction: "Fry the batter." },
	],
});

const getListItems = () =>
	screen.getAllByRole("listitem").map((item) => item.textContent);

const getLinkUrl = (name: RegExp) =>
	new URL(screen.getByRole<HTMLAnchorElement>("link", { name }).href);

describe("RecipeDetail", () => {
	test("renders ingredients, instructions and nutrition in order", async () => {
		// when
		const { container } = await renderWithRouter(
			<RecipeDetail recipe={recipe} />,
		);

		// then
		expect(container.textContent).toContain("Pancakes");
		expect(screen.getByText("Breakfast")).toBeTruthy();
		expect(screen.getByText("Quick")).toBeTruthy();
		expect(
			screen
				.getAllByRole("heading", { level: 2 })
				.map((heading) => heading.textContent),
		).toEqual(["Ingredients", "Instructions", "Nutrition per portion"]);
		expect(getListItems()).toEqual([
			"200 gFlourWhole grain",
			expect.stringMatching(/^3Milk/),
			"Mix everything.",
			"Fry the batter.",
		]);
		expect(screen.queryAllByRole("heading", { level: 3 })).toEqual([]);
		expect(screen.getByLabelText("Portions")).toHaveProperty("value", "4");
		expect(container.textContent).toContain("Calories≥ 150 kcal");
	});

	test("scales the amounts but not the nutrition per portion", async () => {
		// when
		const { container } = await renderWithRouter(
			<RecipeDetail recipe={recipe} rawPortions={6} />,
		);

		// then
		expect(screen.getByLabelText("Portions")).toHaveProperty("value", "6");
		expect(container.textContent).toContain("300 gFlour");
		expect(container.textContent).toContain("Calories≥ 150 kcal");
	});

	test("shows the converted amount below a custom unit", async () => {
		// given
		const customUnit = customUnitFactory.build({
			name: "medium",
			customUnitToConversionUnitFactor: 60,
			conversionUnit: "GRAM",
		});
		const onionRecipe = recipeFactory.build({
			portions: 2,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 1,
					customUnitId: customUnit.id,
					ingredient: ingredientFactory.build({
						name: "Onion",
						customUnits: [customUnit],
					}),
				}),
			],
		});

		// when
		await renderWithRouter(
			<RecipeDetail recipe={onionRecipe} rawPortions={4} />,
		);

		// then
		expect(screen.getByText("2 medium")).toBeTruthy();
		expect(screen.getByText("120 g")).toBeTruthy();
	});

	test("links to the ingredient with the scaled serving", async () => {
		// when
		await renderWithRouter(<RecipeDetail recipe={recipe} rawPortions={6} />);

		// then
		const url = getLinkUrl(/Flour/);
		expect(url.pathname).toBe(`/ingredients/${flour.id}`);
		expect(Object.fromEntries(url.searchParams)).toEqual({
			variantId: flourVariant.id,
			servingSize: "300",
			unit: "GRAM",
		});
	});

	test("links to the shop of the used variant next to the ingredient", async () => {
		// given
		const variants = [
			ingredientVariantFactory.build({
				defaultVariant: true,
				shopUrl: "https://shop.example/fresh",
			}),
			ingredientVariantFactory.build({
				description: "Frozen",
				shopUrl: "https://shop.example/frozen",
			}),
		];
		const peas = ingredientFactory.build({
			name: "Peas",
			ingredientVariants: variants,
		});
		const soup = recipeFactory.build({
			recipeIngredients: [
				recipeIngredientFactory.build({
					ingredientVariantId: variants[1].id,
					ingredient: peas,
				}),
				...recipe.recipeIngredients,
			],
		});

		// when
		await renderWithRouter(<RecipeDetail recipe={soup} />);

		// then
		expect(screen.getAllByRole("link", { name: /^Buy/ })).toHaveLength(1);
		const shopLink = screen.getByRole("link", { name: "Buy Peas (Frozen)" });
		expect(shopLink).toHaveProperty("href", "https://shop.example/frozen");
		expect(shopLink).toHaveProperty("target", "_blank");
		const ingredientLink = screen.getByRole("link", { name: /Peas ?Frozen/ });
		expect(ingredientLink.contains(shopLink)).toBe(false);
		expect(getLinkUrl(/Peas ?Frozen/).pathname).toBe(`/ingredients/${peas.id}`);
	});

	test("links to the source of the recipe", async () => {
		// given
		const sourceUrl = "https://www.recipes.example/pancakes";

		// when
		await renderWithRouter(<RecipeDetail recipe={{ ...recipe, sourceUrl }} />);

		// then
		const link = screen.getByRole("link", {
			name: "Source: recipes.example",
		});
		expect(link).toHaveProperty("href", sourceUrl);
		expect(link).toHaveProperty("target", "_blank");
	});

	test("shows no source for a recipe without a link", async () => {
		// when
		await renderWithRouter(<RecipeDetail recipe={recipe} />);

		// then
		expect(screen.queryByRole("link", { name: /^Source:/ })).toBeNull();
	});

	test("links to a sub-recipe with the scaled portions", async () => {
		// given
		const guacamole = subRecipeFactory.build({ name: "Guacamole" });
		const tacos = recipeFactory.build({
			portions: 2,
			recipeIngredients: [
				{ amount: 2, subRecipe: guacamole },
				...recipe.recipeIngredients,
			],
		});

		// when
		await renderWithRouter(<RecipeDetail recipe={tacos} rawPortions={3} />);

		// then
		expect(getListItems()[0]).toBe("3 portionsGuacamoleRecipe");
		const url = getLinkUrl(/Guacamole/);
		expect(url.pathname).toBe(`/recipes/${guacamole.id}`);
		expect(Object.fromEntries(url.searchParams)).toEqual({ portions: "3" });
	});

	test("lists grouped ingredients below the name of their group", async () => {
		// given
		const line = (name: string, groupName?: string) =>
			recipeIngredientFactory.build({
				groupName,
				ingredient: ingredientFactory.build({ name }),
			});
		const cake = recipeFactory.build({
			recipeIngredients: [
				line("Salt"),
				line("Flour", "Dough"),
				line("Milk", "Dough"),
				line("Sugar", "Icing"),
			],
		});

		// when
		await renderWithRouter(<RecipeDetail recipe={cake} />);

		// then
		expect(
			screen
				.getAllByRole("heading", { level: 3 })
				.map((heading) => heading.textContent),
		).toEqual(["Dough", "Icing"]);
		expect(getListItems()).toHaveLength(4);
		const getGroupItems = (name: string) =>
			within(screen.getByRole("list", { name }))
				.getAllByRole("listitem")
				.map((item) => item.textContent);
		expect(getGroupItems("Dough")).toEqual([
			expect.stringContaining("Flour"),
			expect.stringContaining("Milk"),
		]);
		expect(getGroupItems("Icing")).toEqual([expect.stringContaining("Sugar")]);
	});

	test("links without a serving when the unit is unknown", async () => {
		// when
		await renderWithRouter(<RecipeDetail recipe={recipe} />);

		// then
		expect([...getLinkUrl(/Milk/).searchParams.keys()]).toEqual(["variantId"]);
	});

	test("renders an edit link to the recipe's edit route", async () => {
		// when
		await renderWithRouter(<RecipeDetail recipe={recipe} />);

		// then
		expect(getLinkUrl(/Edit recipe/).pathname).toBe(
			`/recipes/${recipe.id}/edit`,
		);
	});

	test("downloads the saved recipe regardless of the selected portions", async () => {
		// given
		await renderWithRouter(<RecipeDetail recipe={recipe} rawPortions={6} />);
		const button = screen.getByRole("button", { name: "Download recipe" });

		// when
		fireEvent.click(button);

		// then
		expect(downloadJson).toHaveBeenCalledExactlyOnceWith(
			"Pancakes.json",
			recipe,
		);
		expect(button.nextElementSibling).toBe(
			screen.getByRole("link", { name: "Edit recipe" }),
		);
	});

	test("renders empty states", async () => {
		// when
		await renderWithRouter(<RecipeDetail recipe={recipeFactory.build()} />);

		// then
		expect(screen.getByText("No ingredients yet.")).toBeTruthy();
		expect(screen.getByText("No instructions yet.")).toBeTruthy();
	});
});
