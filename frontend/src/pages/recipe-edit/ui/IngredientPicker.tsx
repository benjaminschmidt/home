import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { IngredientDto } from "home-api";
import { useEffect, useRef, useState } from "react";
import { createIngredientsQueryOptions } from "@/entities/ingredients";

type IngredientPickerProps = {
	disabled?: boolean;
	errorMessage?: string;
	ingredient: IngredientDto | null;
	onBlur?: () => void;
	onIngredientChange: (ingredient: IngredientDto | null) => void;
};

const SEARCH_DEBOUNCE_MS = 300;

const IngredientPicker = ({
	disabled = false,
	errorMessage,
	ingredient,
	onBlur,
	onIngredientChange,
}: IngredientPickerProps) => {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const timeoutRef = useRef<number | undefined>(undefined);
	const { data, isError, isFetching } = useInfiniteQuery({
		...createIngredientsQueryOptions(search),
		enabled: open,
	});
	// Only the first page is offered, further ingredients are found by searching.
	const results = data?.pages[0] ?? [];
	const resultIds = new Set(results.map(({ id }) => id));
	// The Autocomplete expects its value among the options, even if the search did not find it.
	const options =
		ingredient === null || resultIds.has(ingredient.id)
			? results
			: [ingredient, ...results];

	useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

	return (
		<Autocomplete
			fullWidth
			disabled={disabled}
			open={open}
			onOpen={() => setOpen(true)}
			onClose={() => setOpen(false)}
			value={ingredient}
			onChange={(_, nextIngredient) => onIngredientChange(nextIngredient)}
			onInputChange={(_, nextSearch, reason) => {
				window.clearTimeout(timeoutRef.current);
				if (reason !== "input") {
					setSearch("");
					return;
				}
				timeoutRef.current = window.setTimeout(
					() => setSearch(nextSearch),
					SEARCH_DEBOUNCE_MS,
				);
			}}
			options={options}
			// The server has already filtered the results.
			filterOptions={(allOptions) =>
				allOptions.filter(({ id }) => resultIds.has(id))
			}
			getOptionKey={({ id }) => id}
			getOptionLabel={({ name }) => name}
			getOptionDisabled={({ ingredientVariants }) =>
				ingredientVariants.length === 0
			}
			isOptionEqualToValue={(option, value) => option.id === value.id}
			loading={isFetching}
			noOptionsText={
				isError ? "Couldn't load ingredients" : "No ingredients found"
			}
			renderInput={(params) => (
				<TextField
					{...params}
					label="Ingredient"
					onBlur={onBlur}
					error={errorMessage !== undefined}
					helperText={errorMessage}
				/>
			)}
		/>
	);
};

export { IngredientPicker };
