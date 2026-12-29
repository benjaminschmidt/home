import StarIcon from "@mui/icons-material/Star";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import ListItem from "@mui/material/ListItem";
import Stack from "@mui/material/Stack";
import type { RecipeDto } from "home-api";
import {
	getRecipeNutritionDetailArray,
	RecipeLabels,
} from "@/entities/recipes";
import { CardHeader } from "@/shared/ui/card";
import {
	CompactDescriptionList,
	CompactDescriptionListItem,
} from "@/shared/ui/dl";
import { RouterCardActionArea } from "@/shared/ui/router";

type RecipeListItemProps = {
	recipe: RecipeDto;
};

const RecipeListItem = ({ recipe }: RecipeListItemProps) => {
	return (
		<ListItem disablePadding sx={{ display: "block" }}>
			<Card
				variant="outlined"
				sx={{ height: "100%", display: "flex", flexDirection: "column" }}
			>
				<RouterCardActionArea to="/recipes/$id" params={{ id: recipe.id }}>
					<CardHeader
						title={recipe.name}
						forceCompact
						action={
							recipe.favorite && (
								<StarIcon
									color="primary"
									fontSize="small"
									titleAccess="Favorite"
								/>
							)
						}
					/>

					<CardContent sx={{ pt: 1, pb: 1.5, flexGrow: 1 }}>
						<Stack spacing={1}>
							<CompactDescriptionList>
								<CompactDescriptionListItem
									label="Portions"
									value={`${recipe.portions}`}
								/>
								{getRecipeNutritionDetailArray(recipe).map(
									({ label, value }) => (
										<CompactDescriptionListItem
											key={label}
											label={label}
											value={value}
										/>
									),
								)}
							</CompactDescriptionList>
							<RecipeLabels labels={recipe.labels} />
						</Stack>
					</CardContent>
				</RouterCardActionArea>
			</Card>
		</ListItem>
	);
};

export { RecipeListItem };
