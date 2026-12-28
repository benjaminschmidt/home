import type { IngredientDto } from "home-api";
import type { RefObject } from "react";
import { IngredientListItem } from "@/pages/ingredient-list/ui/IngredientListItem.tsx";
import { CardGrid } from "@/shared/ui/list";

type IngredientListProps = {
	ingredients: IngredientDto[];
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const IngredientList = ({ ingredients, sentinelRef }: IngredientListProps) => {
	return (
		<CardGrid sentinelRef={sentinelRef}>
			{ingredients.map((ingredient) => (
				<IngredientListItem key={ingredient.id} ingredient={ingredient} />
			))}
		</CardGrid>
	);
};

export { IngredientList };
