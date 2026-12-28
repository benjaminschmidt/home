import { createFileRoute } from "@tanstack/react-router";
import { EditRecipePage } from "@/pages/recipe-edit";

const Component = () => {
	const navigate = Route.useNavigate();

	return (
		<EditRecipePage
			mode="create"
			onCancel={() => {
				void navigate({ to: "/recipes" });
			}}
			onCreated={(recipeDto) => {
				void navigate({
					to: "/recipes/$id/edit",
					params: { id: recipeDto.id },
					replace: true,
				});
			}}
		/>
	);
};

export const Route = createFileRoute("/recipes/add")({
	component: Component,
});
