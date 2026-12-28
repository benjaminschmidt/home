import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { createRecipeIdQueryOptions } from "@/entities/recipes";
import { EditRecipePage } from "@/pages/recipe-edit";
import { QueryErrorState } from "@/shared/ui/QueryErrorState.tsx";

const Component = () => {
	const { id } = Route.useParams();
	const navigate = Route.useNavigate();
	const { data } = useSuspenseQuery(createRecipeIdQueryOptions(id));

	return (
		<EditRecipePage
			mode="edit"
			recipeDto={data}
			onCancel={() => {
				void navigate({ to: "/recipes/$id", params: { id } });
			}}
			onDeleted={() => {
				void navigate({ to: "/recipes", replace: true });
			}}
		/>
	);
};

export const Route = createFileRoute("/recipes/$id_/edit")({
	component: Component,
	errorComponent: ({ error }) => (
		<QueryErrorState error={error} title="Couldn't load recipe" />
	),
	loader: {
		handler: async ({ context: { queryClient }, params: { id } }) => {
			await queryClient.query(createRecipeIdQueryOptions(id));
		},
		staleReloadMode: "blocking",
	},
	params: {
		parse: (params) => z.object({ id: z.uuid() }).parse(params),
	},
});
