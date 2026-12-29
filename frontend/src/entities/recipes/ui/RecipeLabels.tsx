import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";

type RecipeLabelsProps = {
	labels: string[];
};

const RecipeLabels = ({ labels }: RecipeLabelsProps) => {
	if (labels.length === 0) return null;

	return (
		<Stack direction="row" useFlexGap spacing={0.5} sx={{ flexWrap: "wrap" }}>
			{labels.map((label) => (
				<Chip key={label} label={label} size="small" />
			))}
		</Stack>
	);
};

export { RecipeLabels };
