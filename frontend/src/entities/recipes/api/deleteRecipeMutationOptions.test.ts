import type { MutationFunctionContext } from "@tanstack/react-query";
import { QueryClient } from "@tanstack/react-query";
import { deleteRecipe } from "home-api";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createDeleteRecipeMutationOptions } from "@/entities/recipes/api/deleteRecipeMutationOptions.ts";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return {
		...actual,
		deleteRecipe: vi.fn(),
	};
});

afterEach(() => {
	vi.clearAllMocks();
});

describe("createDeleteRecipeMutationOptions", () => {
	test("deletes a recipe and refreshes recipe queries", async () => {
		// given
		const queryClient = new QueryClient();
		const recipeId = "recipe-id";
		const removeQueries = vi.spyOn(queryClient, "removeQueries");
		const invalidateQueries = vi
			.spyOn(queryClient, "invalidateQueries")
			.mockResolvedValue();
		vi.mocked(deleteRecipe).mockResolvedValue({
			data: undefined,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		const options = createDeleteRecipeMutationOptions(queryClient);

		// when
		await options.mutationFn?.(recipeId, {} as MutationFunctionContext);
		options.onSuccess?.(
			undefined,
			recipeId,
			undefined,
			{} as MutationFunctionContext,
		);

		// then
		expect(vi.mocked(deleteRecipe)).toHaveBeenCalledWith({
			path: { recipeId },
		});
		expect(removeQueries).toHaveBeenCalledWith({
			queryKey: ["recipe", recipeId],
		});
		expect(invalidateQueries).toHaveBeenCalledWith({
			queryKey: ["recipes"],
		});
		expect(invalidateQueries).toHaveBeenCalledWith({
			queryKey: ["labels"],
		});
	});

	test("turns a delete API error into a mutation error", async () => {
		// given
		const queryClient = new QueryClient();
		vi.mocked(deleteRecipe).mockResolvedValue({
			data: undefined,
			error: { message: "Recipe is still in use" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		const options = createDeleteRecipeMutationOptions(queryClient);

		// when
		const deletion = options.mutationFn?.(
			"recipe-id",
			{} as MutationFunctionContext,
		);

		// then
		await expect(deletion).rejects.toThrow("Recipe is still in use");
	});
});
