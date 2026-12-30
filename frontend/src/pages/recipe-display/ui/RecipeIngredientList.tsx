import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { RecipeIngredientDto } from "home-api";
import { useId } from "react";
import { ShopLinkButton } from "@/entities/ingredients";
import {
	getRecipeIngredientDetail,
	getRecipeLine,
	getSubRecipeDetail,
} from "@/entities/recipes";
import { groupRecipeIngredients } from "@/pages/recipe-display/model/ingredientGroups.ts";
import { RouterListItemButton } from "@/shared/ui/router";

const buttonSx = {
	alignItems: "baseline",
	gap: 2,
	px: 1,
	py: 0.5,
	borderRadius: 1,
};

type LineContentProps = {
	amount: string;
	convertedAmount?: string;
	name: string;
	description?: string;
};

const LineContent = ({
	amount,
	convertedAmount,
	name,
	description,
}: LineContentProps) => (
	<>
		<ListItemText
			primary={amount}
			secondary={convertedAmount}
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
			primary={name}
			secondary={description}
			sx={{ overflowWrap: "anywhere" }}
		/>
	</>
);

type RecipeIngredientListItemProps = {
	recipeIngredient: RecipeIngredientDto;
	scale: number;
};

const RecipeIngredientListItem = ({
	recipeIngredient,
	scale,
}: RecipeIngredientListItemProps) => {
	const line = getRecipeLine(recipeIngredient);

	if (line.type === "subRecipe") {
		const { portions, formattedAmount } = getSubRecipeDetail(line, scale);

		return (
			<ListItem disablePadding>
				<RouterListItemButton
					to="/recipes/$id"
					params={{ id: line.subRecipe.id }}
					search={{ portions }}
					sx={buttonSx}
				>
					<LineContent
						amount={formattedAmount}
						name={line.subRecipe.name}
						description="Recipe"
					/>
				</RouterListItemButton>
			</ListItem>
		);
	}

	const { amount, unit, formattedAmount, formattedConvertedAmount, variant } =
		getRecipeIngredientDetail(line, scale);

	return (
		<ListItem disablePadding>
			<RouterListItemButton
				to="/ingredients/$id"
				params={{ id: line.ingredient.id }}
				search={{
					variantId: line.ingredientVariantId,
					// Without a known unit, the amount would be read in the unit of the variant.
					servingSize: unit !== undefined ? amount : undefined,
					unit,
				}}
				sx={buttonSx}
			>
				<LineContent
					amount={formattedAmount}
					convertedAmount={formattedConvertedAmount}
					name={line.ingredient.name}
					description={variant?.description}
				/>
			</RouterListItemButton>
			{variant?.shopUrl !== undefined && (
				<ShopLinkButton
					shopUrl={variant.shopUrl}
					ingredientName={line.ingredient.name}
					variantDescription={variant.description}
				/>
			)}
		</ListItem>
	);
};

type RecipeIngredientListProps = {
	recipeIngredients: RecipeIngredientDto[];
	scale: number;
};

const RecipeIngredientList = ({
	recipeIngredients,
	scale,
}: RecipeIngredientListProps) => {
	const headingIdPrefix = useId();

	if (recipeIngredients.length === 0) {
		return (
			<Typography variant="body2" sx={{ color: "text.secondary" }}>
				No ingredients yet.
			</Typography>
		);
	}

	return (
		<Stack spacing={3}>
			{groupRecipeIngredients(recipeIngredients).map((group, groupIndex) => {
				const headingId = `${headingIdPrefix}-${groupIndex}`;

				return (
					<Box key={group.name ?? ""}>
						{group.name !== undefined && (
							<Typography
								id={headingId}
								component="h3"
								sx={{
									typography: "body2",
									fontWeight: "fontWeightBold",
									overflowWrap: "anywhere",
									pb: 0.75,
									mb: 0.5,
									borderBottom: 1,
									borderColor: "divider",
								}}
							>
								{group.name}
							</Typography>
						)}
						<List
							disablePadding
							aria-labelledby={group.name !== undefined ? headingId : undefined}
							sx={{ mx: -1 }}
						>
							{group.recipeIngredients.map((recipeIngredient, index) => (
								<RecipeIngredientListItem
									// biome-ignore lint/suspicious/noArrayIndexKey: The same ingredient can occur multiple times and the list is static.
									key={index}
									recipeIngredient={recipeIngredient}
									scale={scale}
								/>
							))}
						</List>
					</Box>
				);
			})}
		</Stack>
	);
};

export { RecipeIngredientList };
