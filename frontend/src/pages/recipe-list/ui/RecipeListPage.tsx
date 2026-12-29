import type { RecipeDto } from "home-api";
import type { RefObject } from "react";
import { LabelFilter } from "@/pages/recipe-list/ui/LabelFilter.tsx";
import { RecipeList } from "@/pages/recipe-list/ui/RecipeList.tsx";
import { SearchableListPage } from "@/shared/ui/list";

type RecipeListPageProps = {
	recipes: RecipeDto[];
	search: string;
	onSearchChange: (search: string) => void;
	labels: string[];
	selectedLabel?: string;
	onLabelChange: (label?: string) => void;
	sentinelRef?: RefObject<HTMLDivElement | null>;
};

const RecipeListPage = ({
	recipes,
	search,
	onSearchChange,
	labels,
	selectedLabel,
	onLabelChange,
	sentinelRef,
}: RecipeListPageProps) => {
	return (
		<SearchableListPage
			search={search}
			onSearchChange={onSearchChange}
			addTo="/recipes/add"
			addLabel="Add recipe"
			filters={
				<LabelFilter
					labels={labels}
					selectedLabel={selectedLabel}
					onLabelChange={onLabelChange}
				/>
			}
		>
			<RecipeList recipes={recipes} sentinelRef={sentinelRef} />
		</SearchableListPage>
	);
};

export { RecipeListPage };
