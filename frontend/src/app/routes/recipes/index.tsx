import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { createRecipesQueryOptions } from "@/entities/recipes";
import { RecipeListPage } from "@/pages/recipe-list";
import { useInfiniteScroll } from "@/shared/lib/useInfiniteScroll.ts";
import { QueryErrorState } from "@/shared/ui/QueryErrorState.tsx";

const RecipesPage = () => {
	const { search } = Route.useSearch();
	const navigate = Route.useNavigate();
	const recipesQueryOptions = createRecipesQueryOptions(search);
	const { data, isFetchingNextPage, fetchNextPage, hasNextPage } =
		useSuspenseInfiniteQuery(recipesQueryOptions);
	const handleSearchChange = (nextSearch: string) => {
		navigate({
			search: {
				search: nextSearch || undefined,
			},
			replace: true,
		});
	};

	const sentinelRef = useInfiniteScroll({
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
	});

	return (
		<RecipeListPage
			recipes={data.pages.flat()}
			search={search ?? ""}
			onSearchChange={handleSearchChange}
			sentinelRef={sentinelRef}
		/>
	);
};

const Route = createFileRoute("/recipes/")({
	component: RecipesPage,
	errorComponent: ({ error }) => (
		<QueryErrorState error={error} title="Couldn't load recipes" />
	),
	validateSearch: (search) => {
		return z
			.object({
				search: z.string().optional(),
			})
			.parse(search);
	},
	loaderDeps: ({ search }) => ({
		search: search.search,
	}),
	loader: ({ context: { queryClient }, deps }) =>
		queryClient.ensureInfiniteQueryData(createRecipesQueryOptions(deps.search)),
});

export { Route };
