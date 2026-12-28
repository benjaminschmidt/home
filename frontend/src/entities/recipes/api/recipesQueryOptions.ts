import { infiniteQueryOptions } from "@tanstack/react-query";
import { listRecipes } from "home-api";

const RECIPES_PAGE_SIZE = 10;

const createRecipesQueryOptions = (search?: string) => {
	const trimmedSearch = search?.trim() || undefined;

	return infiniteQueryOptions({
		queryKey: ["recipes", { search: trimmedSearch }],
		queryFn: async ({ pageParam }) => {
			const response = await listRecipes({
				query: {
					page: pageParam,
					size: RECIPES_PAGE_SIZE,
					search: trimmedSearch,
				},
				throwOnError: true,
			});
			return response.data;
		},
		initialPageParam: 0,
		getNextPageParam: (lastPage, _, lastPageParam) => {
			if (lastPage.length < RECIPES_PAGE_SIZE) return undefined;
			return lastPageParam + 1;
		},
	});
};

export { createRecipesQueryOptions };
