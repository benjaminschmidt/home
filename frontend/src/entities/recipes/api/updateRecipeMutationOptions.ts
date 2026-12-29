import type { QueryClient, UseMutationOptions } from "@tanstack/react-query";
import type { RecipeDto, RecipeWriteRequest } from "home-api";
import { updateRecipe } from "home-api";
import { getMutationResponseData } from "@/shared/api";

type UpdateRecipeVariables = {
	recipeId: string;
	recipeWriteRequest: RecipeWriteRequest;
};

const createUpdateRecipeMutationOptions = (
	queryClient: QueryClient,
): UseMutationOptions<RecipeDto, Error, UpdateRecipeVariables> => ({
	mutationFn: async ({ recipeId, recipeWriteRequest }) => {
		const response = await updateRecipe({
			path: { recipeId },
			body: recipeWriteRequest,
		});

		return getMutationResponseData(response, "Failed to update recipe");
	},
	onSuccess: (recipeDto) => {
		queryClient.setQueryData(["recipe", recipeDto.id], recipeDto);
		void queryClient.invalidateQueries({ queryKey: ["recipes"] });
		void queryClient.invalidateQueries({ queryKey: ["labels"] });
	},
});

export { createUpdateRecipeMutationOptions };
