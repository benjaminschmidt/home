import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef } from "react";
import { getIngredientVariantOptions } from "@/entities/ingredients";
import {
	createEmptyRecipeIngredient,
	createEmptySubRecipe,
	createUnitItems,
	getIngredientSelection,
	recipeFormCompositionOptions,
	withForm,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { IngredientPicker } from "@/pages/recipe-edit/ui/IngredientPicker.tsx";
import { RecipePicker } from "@/pages/recipe-edit/ui/RecipePicker.tsx";
import { SelectField, TextField } from "@/shared/ui/form";
import { ReorderableRow } from "@/shared/ui/list";

const rowPropsDefault: { disabled: boolean; index: number } = {
	disabled: false,
	index: 0,
};

const IngredientRowFields = withForm({
	...recipeFormCompositionOptions,
	props: rowPropsDefault,
	render: ({ form, disabled, index }) => (
		<>
			<form.AppField name={`recipeIngredients[${index}].ingredient`}>
				{(field) => (
					<IngredientPicker
						disabled={disabled}
						ingredient={field.state.value}
						onBlur={field.handleBlur}
						onIngredientChange={(ingredient) => {
							const selection = getIngredientSelection(ingredient);
							form.setFieldValue(
								`recipeIngredients[${index}].variantId`,
								selection.variantId,
							);
							form.setFieldValue(
								`recipeIngredients[${index}].unit`,
								selection.unit,
							);
							field.handleChange(selection.ingredient);
						}}
						errorMessage={
							field.state.meta.isTouched
								? field.state.meta.errors[0]?.message
								: undefined
						}
					/>
				)}
			</form.AppField>
			<form.Subscribe
				selector={(state) => {
					const row = state.values.recipeIngredients[index];
					return row?.type === "ingredient" ? row.ingredient : null;
				}}
			>
				{(ingredient) => (
					<>
						{ingredient !== null &&
							ingredient.ingredientVariants.length > 1 && (
								<form.AppField name={`recipeIngredients[${index}].variantId`}>
									{(field) => (
										<SelectField
											disabled={disabled}
											label="Variant"
											value={field.state.value}
											handleChange={field.handleChange}
											items={getIngredientVariantOptions(
												ingredient.ingredientVariants,
											).map(({ id, value }) => ({
												type: "option",
												key: id,
												value: id,
												label: value,
											}))}
										/>
									)}
								</form.AppField>
							)}
						<Box
							sx={{
								display: "grid",
								gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
								gap: 1.5,
							}}
						>
							<form.AppField name={`recipeIngredients[${index}].amount`}>
								{(field) => (
									<TextField
										disabled={disabled}
										label="Amount"
										inputMode="decimal"
										value={field.state.value}
										handleBlur={field.handleBlur}
										handleChange={field.handleChange}
										errorMessage={
											field.state.meta.isTouched
												? field.state.meta.errors[0]?.message
												: undefined
										}
									/>
								)}
							</form.AppField>
							<form.AppField name={`recipeIngredients[${index}].unit`}>
								{(field) => (
									<SelectField
										disabled={disabled}
										label="Unit"
										value={field.state.value}
										handleChange={field.handleChange}
										items={createUnitItems(ingredient)}
										errorMessage={
											ingredient !== null && field.state.meta.isTouched
												? field.state.meta.errors[0]?.message
												: undefined
										}
									/>
								)}
							</form.AppField>
						</Box>
					</>
				)}
			</form.Subscribe>
		</>
	),
});

const subRecipeRowPropsDefault: typeof rowPropsDefault & { recipeId?: string } =
	rowPropsDefault;

const SubRecipeRowFields = withForm({
	...recipeFormCompositionOptions,
	props: subRecipeRowPropsDefault,
	render: ({ form, disabled, index, recipeId }) => (
		<>
			<form.AppField name={`recipeIngredients[${index}].subRecipe`}>
				{(field) => (
					<RecipePicker
						containingRecipeId={recipeId}
						disabled={disabled}
						recipe={field.state.value}
						onBlur={field.handleBlur}
						onRecipeChange={field.handleChange}
						errorMessage={
							field.state.meta.isTouched
								? field.state.meta.errors[0]?.message
								: undefined
						}
					/>
				)}
			</form.AppField>
			<form.AppField name={`recipeIngredients[${index}].amount`}>
				{(field) => (
					<TextField
						disabled={disabled}
						label="Portions"
						inputMode="decimal"
						value={field.state.value}
						handleBlur={field.handleBlur}
						handleChange={field.handleChange}
						errorMessage={
							field.state.meta.isTouched
								? field.state.meta.errors[0]?.message
								: undefined
						}
					/>
				)}
			</form.AppField>
		</>
	),
});

const fieldsPropsDefault: { disabled: boolean; recipeId?: string } = {
	disabled: false,
};

const RecipeIngredientFields = withForm({
	...recipeFormCompositionOptions,
	props: fieldsPropsDefault,
	render: function Render({ form, disabled, recipeId }) {
		const newRowCounter = useRef(0);
		const createRowKey = () => {
			const key = `new-${newRowCounter.current}`;
			newRowCounter.current += 1;
			return key;
		};

		return (
			<form.AppField name="recipeIngredients" mode="array">
				{(arrayField) => (
					<Stack spacing={3}>
						{arrayField.state.value.length === 0 && (
							<Typography variant="body2" sx={{ color: "text.secondary" }}>
								No ingredients yet.
							</Typography>
						)}
						{arrayField.state.value.map(({ key, type }, index) => (
							<ReorderableRow
								key={key}
								label={type === "ingredient" ? "Ingredient" : "Recipe"}
								index={index}
								count={arrayField.state.value.length}
								disabled={disabled}
								onMove={(from, to) => arrayField.moveValue(from, to)}
								onRemove={(removedIndex) =>
									arrayField.removeValue(removedIndex)
								}
							>
								{type === "ingredient" ? (
									<IngredientRowFields
										form={form}
										disabled={disabled}
										index={index}
									/>
								) : (
									<SubRecipeRowFields
										form={form}
										disabled={disabled}
										index={index}
										recipeId={recipeId}
									/>
								)}
							</ReorderableRow>
						))}
						<Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
							<Button
								startIcon={<AddIcon />}
								disabled={disabled}
								onClick={() =>
									arrayField.pushValue(
										createEmptyRecipeIngredient(createRowKey()),
									)
								}
							>
								Add ingredient
							</Button>
							<Button
								startIcon={<AddIcon />}
								disabled={disabled}
								onClick={() =>
									arrayField.pushValue(createEmptySubRecipe(createRowKey()))
								}
							>
								Add recipe
							</Button>
						</Box>
					</Stack>
				)}
			</form.AppField>
		);
	},
});

export { RecipeIngredientFields };
