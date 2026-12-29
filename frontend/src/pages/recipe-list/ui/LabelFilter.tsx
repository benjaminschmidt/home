import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";

type LabelFilterProps = {
	labels: string[];
	selectedLabel?: string;
	onLabelChange: (label?: string) => void;
};

const LabelFilter = ({
	labels,
	selectedLabel,
	onLabelChange,
}: LabelFilterProps) => {
	const isSelected = (label: string) =>
		label.toLowerCase() === selectedLabel?.toLowerCase();
	// A label from the URL may no longer exist, but it must be possible to clear it.
	const options =
		selectedLabel === undefined || labels.some(isSelected)
			? labels
			: [selectedLabel, ...labels];

	if (options.length === 0) return null;

	return (
		<Stack
			role="group"
			aria-label="Filter by label"
			direction="row"
			spacing={1}
			useFlexGap
			sx={{
				flexWrap: { sm: "wrap" },
				justifyContent: { sm: "center" },
				overflowX: "auto",
				pt: 1,
			}}
		>
			{options.map((label) => {
				const selected = isSelected(label);

				return (
					<Chip
						key={label}
						aria-pressed={selected}
						color={selected ? "primary" : "default"}
						label={label}
						onClick={() => onLabelChange(selected ? undefined : label)}
						size="small"
						sx={{ flexShrink: 0 }}
						variant={selected ? "filled" : "outlined"}
					/>
				);
			})}
		</Stack>
	);
};

export { LabelFilter };
