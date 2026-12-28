import type { RecipeDto } from "home-api";
import type { RefObject } from "react";
import { RecipeList } from "@/pages/recipe-list/ui/RecipeList.tsx";
import { SearchableListPage } from "@/shared/ui/list";

type RecipeListPageProps = {
	recipes: RecipeDto[];
	search: string;
	onSearchChange: (search: string) => void;
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const RecipeListPage = ({
	recipes,
	search,
	onSearchChange,
	sentinelRef,
}: RecipeListPageProps) => {
	return (
		<SearchableListPage
			search={search}
			onSearchChange={onSearchChange}
			addTo="/recipes/add"
			addLabel="Add recipe"
		>
			<RecipeList recipes={recipes} sentinelRef={sentinelRef} />
		</SearchableListPage>
	);
};

export { RecipeListPage };
