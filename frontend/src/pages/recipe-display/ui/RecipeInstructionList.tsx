import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { RecipeInstructionDto } from "home-api";

type RecipeInstructionListProps = {
	recipeInstructions: RecipeInstructionDto[];
};

const RecipeInstructionList = ({
	recipeInstructions,
}: RecipeInstructionListProps) => {
	if (recipeInstructions.length === 0) {
		return (
			<Typography variant="body2" sx={{ color: "text.secondary" }}>
				No instructions yet.
			</Typography>
		);
	}

	return (
		<Box
			component="ol"
			sx={{
				display: "flex",
				flexDirection: "column",
				gap: 1.5,
				m: 0,
				pl: 3,
				"& > li::marker": {
					color: "text.secondary",
					fontWeight: "fontWeightBold",
				},
			}}
		>
			{recipeInstructions.map(({ instruction }, index) => (
				<Typography
					// biome-ignore lint/suspicious/noArrayIndexKey: Steps have no id, can have the same text and the list is static.
					key={index}
					component="li"
					sx={{ pl: 0.5, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
				>
					{instruction}
				</Typography>
			))}
		</Box>
	);
};

export { RecipeInstructionList };
