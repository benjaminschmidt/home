import { QueryClient } from "@tanstack/react-query";
import { listRecipes } from "home-api";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createRecipesQueryOptions } from "@/entities/recipes/api/recipesQueryOptions.ts";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return {
		...actual,
		listRecipes: vi.fn(),
	};
});

afterEach(() => {
	vi.clearAllMocks();
});

describe("createRecipesQueryOptions", () => {
	test("loads a page with a trimmed search term and a label", async () => {
		// given
		const recipes = [
			{
				id: "recipe-id",
				name: "Pancakes",
				portions: 1,
				favorite: false,
				labels: ["Quick"],
				recipeIngredients: [],
				recipeInstructions: [],
			},
		];
		vi.mocked(listRecipes).mockResolvedValue({
			data: recipes,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		const options = createRecipesQueryOptions({
			search: "  pancakes  ",
			label: "Quick",
		});
		const queryClient = new QueryClient();

		// when
		const result = await queryClient.fetchInfiniteQuery(options);

		// then
		expect(result.pages).toEqual([recipes]);
		expect(vi.mocked(listRecipes)).toHaveBeenCalledWith({
			query: { page: 0, size: 10, search: "pancakes", label: "Quick" },
			throwOnError: true,
		});
	});

	test("propagates a list request failure", async () => {
		// given
		const error = new Error("Recipes could not be loaded");
		vi.mocked(listRecipes).mockRejectedValue(error);
		const options = createRecipesQueryOptions();
		const queryClient = new QueryClient();

		// when
		const request = queryClient.fetchInfiniteQuery(options);

		// then
		await expect(request).rejects.toBe(error);
	});
});
