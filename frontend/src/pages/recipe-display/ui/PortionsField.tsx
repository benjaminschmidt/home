import InputAdornment from "@mui/material/InputAdornment";
import { useState } from "react";
import {
	formatPortions,
	portionsSchema,
} from "@/pages/recipe-display/model/portions.ts";
import { ResetButton } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/form";

type PortionsFieldProps = {
	portions: number;
	defaultPortions: number;
	onPortionsChange?: (portions?: number) => void;
};

const PortionsField = ({
	portions,
	defaultPortions,
	onPortionsChange,
}: PortionsFieldProps) => {
	const [draft, setDraft] = useState(formatPortions(portions));
	const errorMessage =
		portionsSchema.safeParse(draft).error?.issues[0]?.message;

	return (
		<TextField
			label="Portions"
			inputMode="decimal"
			value={draft}
			handleChange={(nextDraft) => {
				setDraft(nextDraft);
				const parsedPortions = portionsSchema.safeParse(nextDraft);
				if (parsedPortions.success) onPortionsChange?.(parsedPortions.data);
			}}
			handleBlur={() => setDraft(formatPortions(portions))}
			errorMessage={errorMessage}
			endAdornment={
				<InputAdornment position="end">
					<ResetButton
						disabled={portions === defaultPortions}
						onClick={() => {
							setDraft(formatPortions(defaultPortions));
							onPortionsChange?.(undefined);
						}}
					/>
				</InputAdornment>
			}
		/>
	);
};

export { PortionsField };
