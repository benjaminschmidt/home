import type { QueryClient, UseMutationOptions } from "@tanstack/react-query";
import { deleteRecipe } from "home-api";
import { throwIfMutationResponseError } from "@/shared/api";

const createDeleteRecipeMutationOptions = (
	queryClient: QueryClient,
): UseMutationOptions<void, Error, string> => ({
	mutationFn: async (recipeId) => {
		const response = await deleteRecipe({
			path: { recipeId },
		});

		throwIfMutationResponseError(response.error, "Failed to delete recipe");
	},
	onSuccess: (_, recipeId) => {
		queryClient.removeQueries({ queryKey: ["recipe", recipeId] });
		void queryClient.invalidateQueries({ queryKey: ["recipes"] });
		void queryClient.invalidateQueries({ queryKey: ["labels"] });
	},
});

export { createDeleteRecipeMutationOptions };
