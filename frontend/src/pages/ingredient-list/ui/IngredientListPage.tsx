import type { IngredientDto } from "home-api";
import type { RefObject } from "react";
import { IngredientList } from "@/pages/ingredient-list/ui/IngredientList.tsx";
import { SearchableListPage } from "@/shared/ui/list";

type IngredientListPageProps = {
	ingredients: IngredientDto[];
	search: string;
	onSearchChange: (search: string) => void;
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const IngredientListPage = ({
	ingredients,
	search,
	onSearchChange,
	sentinelRef,
}: IngredientListPageProps) => {
	return (
		<SearchableListPage
			search={search}
			onSearchChange={onSearchChange}
			addTo="/ingredients/add"
			addLabel="Add ingredient"
		>
			<IngredientList ingredients={ingredients} sentinelRef={sentinelRef} />
		</SearchableListPage>
	);
};

export { IngredientListPage };
