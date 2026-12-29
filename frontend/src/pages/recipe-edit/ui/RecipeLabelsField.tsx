import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createLabelsQueryOptions } from "@/entities/recipes";
import { normalizeLabels } from "@/pages/recipe-edit/model/labels.ts";
import { MAX_LABEL_LENGTH } from "@/pages/recipe-edit/model/recipeFormSchema.ts";

type RecipeLabelsFieldProps = {
	disabled?: boolean;
	labels: string[];
	onBlur?: () => void;
	onLabelsChange: (labels: string[]) => void;
};

/** Selects existing labels or adds new ones. */
const RecipeLabelsField = ({
	disabled = false,
	labels,
	onBlur,
	onLabelsChange,
}: RecipeLabelsFieldProps) => {
	const [draftLabel, setDraftLabel] = useState("");
	// The suggestions are optional, so labels can still be entered if they cannot be loaded.
	const { data: existingLabels = [] } = useQuery(createLabelsQueryOptions());

	const handleBlur = () => {
		// Otherwise, a label that was typed but not confirmed would not be saved.
		if (draftLabel.trim() !== "")
			onLabelsChange(normalizeLabels([...labels, draftLabel], existingLabels));
		setDraftLabel("");
		onBlur?.();
	};

	return (
		<Autocomplete
			multiple
			freeSolo
			filterSelectedOptions
			fullWidth
			disabled={disabled}
			options={existingLabels}
			value={labels}
			onChange={(_, nextLabels) =>
				onLabelsChange(normalizeLabels(nextLabels, existingLabels))
			}
			inputValue={draftLabel}
			onInputChange={(_, nextDraftLabel) => setDraftLabel(nextDraftLabel)}
			onBlur={handleBlur}
			renderInput={(params) => (
				<TextField
					{...params}
					label="Labels"
					helperText="Press Enter to add a new label"
					slotProps={{
						...params.slotProps,
						htmlInput: {
							...params.slotProps.htmlInput,
							maxLength: MAX_LABEL_LENGTH,
						},
					}}
				/>
			)}
		/>
	);
};

export { RecipeLabelsField };
