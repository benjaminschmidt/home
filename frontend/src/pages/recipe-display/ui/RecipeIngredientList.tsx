import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import type { RecipeIngredientDto } from "home-api";
import { getRecipeIngredientDetail } from "@/entities/recipes";
import { RouterListItemButton } from "@/shared/ui/router";

type RecipeIngredientListProps = {
	recipeIngredients: RecipeIngredientDto[];
	scale: number;
};

const RecipeIngredientList = ({
	recipeIngredients,
	scale,
}: RecipeIngredientListProps) => {
	if (recipeIngredients.length === 0) {
		return (
			<Typography variant="body2" sx={{ color: "text.secondary" }}>
				No ingredients yet.
			</Typography>
		);
	}

	return (
		<List disablePadding sx={{ mx: -1 }}>
			{recipeIngredients.map((recipeIngredient, index) => {
				const { ingredient, ingredientVariantId } = recipeIngredient;
				const {
					amount,
					unit,
					formattedAmount,
					formattedConvertedAmount,
					variantDescription,
				} = getRecipeIngredientDetail(recipeIngredient, scale);

				return (
					<ListItem
						// biome-ignore lint/suspicious/noArrayIndexKey: The same ingredient can occur multiple times and the list is static.
						key={index}
						disablePadding
					>
						<RouterListItemButton
							to="/ingredients/$id"
							params={{ id: ingredient.id }}
							search={{
								variantId: ingredientVariantId,
								// Without a known unit, the amount would be read in the unit of the variant.
								servingSize: unit !== undefined ? amount : undefined,
								unit,
							}}
							sx={{
								alignItems: "baseline",
								gap: 2,
								px: 1,
								py: 0.5,
								borderRadius: 1,
							}}
						>
							<ListItemText
								primary={formattedAmount}
								secondary={formattedConvertedAmount}
								slotProps={{
									primary: { sx: { fontWeight: "fontWeightBold" } },
								}}
								sx={{
									flex: "none",
									width: { xs: 96, sm: 128 },
									overflowWrap: "anywhere",
								}}
							/>
							<ListItemText
								primary={ingredient.name}
								secondary={variantDescription}
								sx={{ overflowWrap: "anywhere" }}
							/>
						</RouterListItemButton>
					</ListItem>
				);
			})}
		</List>
	);
};

export { RecipeIngredientList };
