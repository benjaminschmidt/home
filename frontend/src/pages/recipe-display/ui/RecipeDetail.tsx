import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { RecipeDto } from "home-api";
import type { ReactNode } from "react";
import {
	getRecipeNutritionDetailArray,
	RecipeLabels,
} from "@/entities/recipes";
import { PortionsField } from "@/pages/recipe-display/ui/PortionsField.tsx";
import { RecipeIngredientList } from "@/pages/recipe-display/ui/RecipeIngredientList.tsx";
import { RecipeInstructionList } from "@/pages/recipe-display/ui/RecipeInstructionList.tsx";
import { RecipeSource } from "@/pages/recipe-display/ui/RecipeSource.tsx";
import { downloadJson } from "@/shared/lib/downloadJson.ts";
import { CardHeader } from "@/shared/ui/card";
import { DescriptionList, DescriptionListItem } from "@/shared/ui/dl";
import { RouterIconButton } from "@/shared/ui/router";

type SectionProps = {
	title: string;
	children: ReactNode;
};

const Section = ({ title, children }: SectionProps) => (
	<CardContent
		component="section"
		sx={{ py: 2, px: { xs: 2, sm: 2.5 }, "&:last-child": { pb: 2 } }}
	>
		<Typography
			component="h2"
			sx={{ typography: "body1", fontWeight: "fontWeightBold", mb: 2 }}
		>
			{title}
		</Typography>
		{children}
	</CardContent>
);

type RecipeDetailProps = {
	recipe: RecipeDto;
	rawPortions?: number;
	onPortionsChange?: (portions?: number) => void;
};

const RecipeDetail = ({
	recipe,
	rawPortions,
	onPortionsChange,
}: RecipeDetailProps) => {
	const portions = rawPortions ?? recipe.portions;

	return (
		<Box sx={{ mx: "auto", width: "100%", maxWidth: 640 }}>
			<Card variant="outlined" sx={{ overflow: "hidden", width: "100%" }}>
				<CardHeader
					title={recipe.name}
					action={
						<>
							<IconButton
								aria-label="Download recipe"
								onClick={() => downloadJson(`${recipe.name}.json`, recipe)}
							>
								<FileDownloadOutlinedIcon fontSize="small" />
							</IconButton>
							<RouterIconButton
								to="/recipes/$id/edit"
								params={{ id: recipe.id }}
								aria-label="Edit recipe"
							>
								<EditOutlinedIcon fontSize="small" />
							</RouterIconButton>
						</>
					}
				/>

				<CardContent sx={{ py: 2, px: { xs: 2, sm: 2.5 } }}>
					<Stack spacing={2}>
						{(recipe.labels.length > 0 || recipe.sourceUrl !== undefined) && (
							<Stack
								direction="row"
								useFlexGap
								sx={{
									flexWrap: "wrap",
									alignItems: "center",
									justifyContent: "space-between",
									columnGap: 2,
									rowGap: 1,
								}}
							>
								<RecipeLabels labels={recipe.labels} />
								{recipe.sourceUrl !== undefined && (
									<RecipeSource sourceUrl={recipe.sourceUrl} />
								)}
							</Stack>
						)}
						<PortionsField
							portions={portions}
							defaultPortions={recipe.portions}
							onPortionsChange={onPortionsChange}
						/>
					</Stack>
				</CardContent>
				<Divider />

				<Section title="Ingredients">
					<RecipeIngredientList
						recipeIngredients={recipe.recipeIngredients}
						scale={portions / recipe.portions}
					/>
				</Section>
				<Divider />

				<Section title="Instructions">
					<RecipeInstructionList
						recipeInstructions={recipe.recipeInstructions}
					/>
				</Section>
				<Divider />

				<Section title="Nutrition per portion">
					<DescriptionList>
						{getRecipeNutritionDetailArray(recipe).map(({ label, value }) => (
							<DescriptionListItem key={label} label={label} value={value} />
						))}
					</DescriptionList>
				</Section>
			</Card>
		</Box>
	);
};

export { RecipeDetail };
