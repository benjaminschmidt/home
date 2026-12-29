import { MutationObserver, QueryClient } from "@tanstack/react-query";
import type { RecipeWriteRequest } from "home-api";
import { createRecipe } from "home-api";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createRecipeMutationOptions } from "@/entities/recipes/api/createRecipeMutationOptions.ts";
import { recipeFactory } from "@/shared/testing";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return { ...actual, createRecipe: vi.fn() };
});

afterEach(() => {
	vi.clearAllMocks();
});

const recipeWriteRequest: RecipeWriteRequest = {
	name: "Soup",
	portions: 2,
	favorite: false,
	labels: [],
	recipeIngredients: [],
	recipeInstructions: [],
};

describe("createRecipeMutationOptions", () => {
	test("caches the saved recipe and refreshes the list", async () => {
		// given
		const queryClient = new QueryClient();
		const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
		const recipeDto = recipeFactory.build();
		vi.mocked(createRecipe).mockResolvedValue({
			data: recipeDto,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});

		// when
		await new MutationObserver(
			queryClient,
			createRecipeMutationOptions(queryClient),
		).mutate(recipeWriteRequest);

		// then
		expect(createRecipe).toHaveBeenCalledWith({ body: recipeWriteRequest });
		expect(queryClient.getQueryData(["recipe", recipeDto.id])).toEqual(
			recipeDto,
		);
		expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["recipes"] });
		expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["labels"] });
	});
});
