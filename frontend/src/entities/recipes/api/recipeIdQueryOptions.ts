import { queryOptions } from "@tanstack/react-query";
import { getRecipe } from "home-api";

const createRecipeIdQueryOptions = (recipeId: string) =>
	queryOptions({
		queryKey: ["recipe", recipeId],
		queryFn: async () => {
			const response = await getRecipe({
				path: { recipeId },
				throwOnError: true,
			});
			return response.data;
		},
		staleTime: 1000,
	});

export { createRecipeIdQueryOptions };
