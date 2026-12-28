import type { RecipeDto } from "home-api";
import type { RefObject } from "react";
import { RecipeListItem } from "@/pages/recipe-list/ui/RecipeListItem.tsx";
import { CardGrid } from "@/shared/ui/list";

type RecipeListProps = {
	recipes: RecipeDto[];
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const RecipeList = ({ recipes, sentinelRef }: RecipeListProps) => {
	return (
		<CardGrid sentinelRef={sentinelRef}>
			{recipes.map((recipe) => (
				<RecipeListItem key={recipe.id} recipe={recipe} />
			))}
		</CardGrid>
	);
};

export { RecipeList };
