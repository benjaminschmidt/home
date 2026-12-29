import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { containsRecipe, createRecipesQueryOptions } from "@/entities/recipes";
import type { PickedRecipe } from "@/pages/recipe-edit/model/recipeFormSchema.ts";
import { SearchPicker } from "@/pages/recipe-edit/ui/SearchPicker.tsx";

type RecipePickerProps = {
	/** The recipe that is edited. It must not contain itself, not even through the picked recipe. */
	containingRecipeId?: string;
	disabled?: boolean;
	errorMessage?: string;
	recipe: PickedRecipe | null;
	onBlur?: () => void;
	onRecipeChange: (recipe: PickedRecipe | null) => void;
};

const RecipePicker = ({
	containingRecipeId,
	disabled,
	errorMessage,
	recipe,
	onBlur,
	onRecipeChange,
}: RecipePickerProps) => {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const { data, isError, isFetching } = useInfiniteQuery({
		...createRecipesQueryOptions({ search }),
		enabled: open,
	});
	// Only the first page is offered, further recipes are found by searching.
	const recipes = data?.pages[0] ?? [];
	const results = recipes.map(({ id, name }): PickedRecipe => ({ id, name }));
	const cyclicIds = new Set(
		recipes
			.filter(
				(option) =>
					containingRecipeId !== undefined &&
					containsRecipe(option, containingRecipeId),
			)
			.map(({ id }) => id),
	);

	return (
		<SearchPicker
			disabled={disabled}
			errorMessage={errorMessage}
			getOptionDisabled={({ id }) => cyclicIds.has(id)}
			label="Recipe"
			loading={isFetching}
			noOptionsText={isError ? "Couldn't load recipes" : "No recipes found"}
			onBlur={onBlur}
			onOpenChange={setOpen}
			onSearchChange={setSearch}
			onValueChange={onRecipeChange}
			open={open}
			results={results}
			value={recipe}
		/>
	);
};

export { RecipePicker };
