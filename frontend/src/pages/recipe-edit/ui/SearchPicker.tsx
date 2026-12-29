import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useEffect, useRef } from "react";

type SearchPickerProps<Option extends { id: string; name: string }> = {
	disabled?: boolean;
	errorMessage?: string;
	getOptionDisabled?: (option: Option) => boolean;
	label: string;
	loading: boolean;
	noOptionsText: string;
	onBlur?: () => void;
	onOpenChange: (open: boolean) => void;
	onSearchChange: (search: string) => void;
	onValueChange: (value: Option | null) => void;
	open: boolean;
	results: Option[];
	value: Option | null;
};

const SEARCH_DEBOUNCE_MS = 300;

/** Selects one of the results of a search on the server. */
const SearchPicker = <Option extends { id: string; name: string }>({
	disabled = false,
	errorMessage,
	getOptionDisabled,
	label,
	loading,
	noOptionsText,
	onBlur,
	onOpenChange,
	onSearchChange,
	onValueChange,
	open,
	results,
	value,
}: SearchPickerProps<Option>) => {
	const timeoutRef = useRef<number | undefined>(undefined);
	const resultIds = new Set(results.map(({ id }) => id));
	// The Autocomplete expects its value among the options, even if the search did not find it.
	const options =
		value === null || resultIds.has(value.id) ? results : [value, ...results];

	useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

	return (
		<Autocomplete
			fullWidth
			disabled={disabled}
			open={open}
			onOpen={() => onOpenChange(true)}
			onClose={() => onOpenChange(false)}
			value={value}
			onChange={(_, nextValue) => onValueChange(nextValue)}
			onInputChange={(_, nextSearch, reason) => {
				window.clearTimeout(timeoutRef.current);
				if (reason !== "input") {
					onSearchChange("");
					return;
				}
				timeoutRef.current = window.setTimeout(
					() => onSearchChange(nextSearch),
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
			getOptionDisabled={getOptionDisabled}
			isOptionEqualToValue={(option, selected) => option.id === selected.id}
			loading={loading}
			noOptionsText={noOptionsText}
			renderInput={(params) => (
				<TextField
					{...params}
					label={label}
					onBlur={onBlur}
					error={errorMessage !== undefined}
					helperText={errorMessage}
				/>
			)}
		/>
	);
};

export { SearchPicker };
