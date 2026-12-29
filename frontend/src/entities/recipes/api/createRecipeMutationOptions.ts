import type { QueryClient, UseMutationOptions } from "@tanstack/react-query";
import type { RecipeDto, RecipeWriteRequest } from "home-api";
import { createRecipe } from "home-api";
import { getMutationResponseData } from "@/shared/api";

const createRecipeMutationOptions = (
	queryClient: QueryClient,
): UseMutationOptions<RecipeDto, Error, RecipeWriteRequest> => ({
	mutationFn: async (recipeWriteRequest) => {
		const response = await createRecipe({
			body: recipeWriteRequest,
		});

		return getMutationResponseData(response, "Failed to create recipe");
	},
	onSuccess: (recipeDto) => {
		queryClient.setQueryData(["recipe", recipeDto.id], recipeDto);
		void queryClient.invalidateQueries({ queryKey: ["recipes"] });
		void queryClient.invalidateQueries({ queryKey: ["labels"] });
	},
});

export { createRecipeMutationOptions };
