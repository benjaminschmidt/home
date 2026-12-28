import MuiTextField from "@mui/material/TextField";
import type { InputHTMLAttributes, ReactNode } from "react";

type TextFieldProps = {
	disabled?: boolean;
	endAdornment?: ReactNode;
	errorMessage?: string;
	handleBlur?: () => void;
	handleChange: (value: string) => void;
	inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
	label: string;
	multiline?: boolean;
	value: string;
};

const TextField = ({
	disabled = false,
	endAdornment,
	errorMessage,
	handleBlur,
	handleChange,
	inputMode,
	label,
	multiline = false,
	value,
}: TextFieldProps) => (
	<MuiTextField
		disabled={disabled}
		label={label}
		multiline={multiline}
		type="text"
		slotProps={{ htmlInput: { inputMode }, input: { endAdornment } }}
		value={value}
		onChange={(event) => handleChange(event.target.value)}
		onBlur={handleBlur}
		error={errorMessage !== undefined}
		helperText={errorMessage}
		fullWidth
	/>
);

export { TextField };
