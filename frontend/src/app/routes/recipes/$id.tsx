import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { createRecipeIdQueryOptions } from "@/entities/recipes";
import { RecipeDetail } from "@/pages/recipe-display";
import { QueryErrorState } from "@/shared/ui/QueryErrorState.tsx";

const Component = () => {
	const { id } = Route.useParams();
	const { portions } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { data } = useSuspenseQuery(createRecipeIdQueryOptions(id));

	return (
		<RecipeDetail
			key={data.id}
			recipe={data}
			rawPortions={portions}
			onPortionsChange={(nextPortions) => {
				void navigate({
					to: "/recipes/$id",
					params: { id: data.id },
					search: {
						portions: nextPortions === data.portions ? undefined : nextPortions,
					},
					replace: true,
					resetScroll: false,
				});
			}}
		/>
	);
};

export const Route = createFileRoute("/recipes/$id")({
	component: Component,
	errorComponent: ({ error }) => (
		<QueryErrorState error={error} title="Couldn't load recipe" />
	),
	validateSearch: (search) => {
		return z
			.object({
				portions: z.number().positive().optional(),
			})
			.parse(search);
	},
	loader: async ({ context: { queryClient }, params: { id } }) => {
		await queryClient.query({
			...createRecipeIdQueryOptions(id),
			staleTime: "static",
		});
	},
	params: {
		parse: (params) => z.object({ id: z.uuid() }).parse(params),
	},
});
