import { QueryClient } from "@tanstack/react-query";
import { getRecipe } from "home-api";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createRecipeIdQueryOptions } from "@/entities/recipes/api/recipeIdQueryOptions.ts";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return {
		...actual,
		getRecipe: vi.fn(),
	};
});

afterEach(() => {
	vi.clearAllMocks();
});

describe("createRecipeIdQueryOptions", () => {
	test("loads the requested recipe", async () => {
		// given
		const recipeId = "recipe-id";
		const recipe = {
			id: recipeId,
			name: "Pancakes",
			portions: 1,
			favorite: false,
			labels: [],
			recipeIngredients: [],
			recipeInstructions: [],
		};
		vi.mocked(getRecipe).mockResolvedValue({
			data: recipe,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		const options = createRecipeIdQueryOptions(recipeId);
		const queryClient = new QueryClient();

		// when
		const result = await queryClient.fetchQuery(options);

		// then
		expect(result).toEqual(recipe);
		expect(vi.mocked(getRecipe)).toHaveBeenCalledWith({
			path: { recipeId },
			throwOnError: true,
		});
	});

	test("propagates a recipe request failure", async () => {
		// given
		const error = new Error("Recipe could not be loaded");
		vi.mocked(getRecipe).mockRejectedValue(error);
		const options = createRecipeIdQueryOptions("recipe-id");
		const queryClient = new QueryClient();

		// when
		const request = queryClient.fetchQuery(options);

		// then
		await expect(request).rejects.toBe(error);
	});
});
