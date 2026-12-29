import { useInfiniteQuery } from "@tanstack/react-query";
import type { IngredientDto } from "home-api";
import { useState } from "react";
import { createIngredientsQueryOptions } from "@/entities/ingredients";
import { SearchPicker } from "@/pages/recipe-edit/ui/SearchPicker.tsx";

type IngredientPickerProps = {
	disabled?: boolean;
	errorMessage?: string;
	ingredient: IngredientDto | null;
	onBlur?: () => void;
	onIngredientChange: (ingredient: IngredientDto | null) => void;
};

const IngredientPicker = ({
	disabled,
	errorMessage,
	ingredient,
	onBlur,
	onIngredientChange,
}: IngredientPickerProps) => {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const { data, isError, isFetching } = useInfiniteQuery({
		...createIngredientsQueryOptions(search),
		enabled: open,
	});
	// Only the first page is offered, further ingredients are found by searching.
	const results: IngredientDto[] = data?.pages[0] ?? [];

	return (
		<SearchPicker
			disabled={disabled}
			errorMessage={errorMessage}
			getOptionDisabled={({ ingredientVariants }) =>
				ingredientVariants.length === 0
			}
			label="Ingredient"
			loading={isFetching}
			noOptionsText={
				isError ? "Couldn't load ingredients" : "No ingredients found"
			}
			onBlur={onBlur}
			onOpenChange={setOpen}
			onSearchChange={setSearch}
			onValueChange={onIngredientChange}
			open={open}
			results={results}
			value={ingredient}
		/>
	);
};

export { IngredientPicker };
