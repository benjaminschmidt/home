import {
	useSuspenseInfiniteQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
	createLabelsQueryOptions,
	createRecipesQueryOptions,
} from "@/entities/recipes";
import { RecipeListPage } from "@/pages/recipe-list";
import { useInfiniteScroll } from "@/shared/lib/useInfiniteScroll.ts";
import { QueryErrorState } from "@/shared/ui/QueryErrorState.tsx";

const RecipesPage = () => {
	const { search, label } = Route.useSearch();
	const navigate = Route.useNavigate();
	const recipesQueryOptions = createRecipesQueryOptions({ search, label });
	const { data, isFetchingNextPage, fetchNextPage, hasNextPage } =
		useSuspenseInfiniteQuery(recipesQueryOptions);
	const { data: labels } = useSuspenseQuery(createLabelsQueryOptions());
	const handleSearchChange = (nextSearch: string) => {
		navigate({
			search: (previous) => ({
				...previous,
				search: nextSearch || undefined,
			}),
			replace: true,
		});
	};
	const handleLabelChange = (nextLabel?: string) => {
		navigate({
			search: (previous) => ({ ...previous, label: nextLabel }),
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
			labels={labels}
			selectedLabel={label}
			onLabelChange={handleLabelChange}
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
				label: z.string().optional(),
			})
			.parse(search);
	},
	loaderDeps: ({ search }) => ({
		search: search.search,
		label: search.label,
	}),
	loader: ({ context: { queryClient }, deps }) =>
		Promise.all([
			queryClient.ensureInfiniteQueryData(createRecipesQueryOptions(deps)),
			queryClient.ensureQueryData(createLabelsQueryOptions()),
		]),
});

export { Route };
