import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef } from "react";
import { getIngredientVariantOptions } from "@/entities/ingredients";
import {
	createEmptyRecipeIngredient,
	createUnitItems,
	getIngredientSelection,
	recipeFormCompositionOptions,
	withForm,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { IngredientPicker } from "@/pages/recipe-edit/ui/IngredientPicker.tsx";
import { AddButton } from "@/shared/ui/button";
import { SelectField, TextField } from "@/shared/ui/form";
import { ReorderableRow } from "@/shared/ui/list";

const RecipeIngredientFields = withForm({
	...recipeFormCompositionOptions,
	props: {
		disabled: false,
	},
	render: function Render({ form, disabled }) {
		const newRowCounter = useRef(0);

		return (
			<form.AppField name="recipeIngredients" mode="array">
				{(arrayField) => (
					<Stack spacing={3}>
						{arrayField.state.value.length === 0 && (
							<Typography variant="body2" sx={{ color: "text.secondary" }}>
								No ingredients yet.
							</Typography>
						)}
						{arrayField.state.value.map(({ key }, index) => (
							<ReorderableRow
								key={key}
								label="Ingredient"
								index={index}
								count={arrayField.state.value.length}
								disabled={disabled}
								onMove={(from, to) => arrayField.moveValue(from, to)}
								onRemove={(removedIndex) =>
									arrayField.removeValue(removedIndex)
								}
							>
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
									selector={(state) =>
										state.values.recipeIngredients[index]?.ingredient ?? null
									}
								>
									{(ingredient) => (
										<>
											{ingredient !== null &&
												ingredient.ingredientVariants.length > 1 && (
													<form.AppField
														name={`recipeIngredients[${index}].variantId`}
													>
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
												<form.AppField
													name={`recipeIngredients[${index}].amount`}
												>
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
												<form.AppField
													name={`recipeIngredients[${index}].unit`}
												>
													{(field) => (
														<SelectField
															disabled={disabled}
															label="Unit"
															value={field.state.value}
															handleChange={field.handleChange}
															items={createUnitItems(ingredient)}
															errorMessage={
																ingredient !== null &&
																field.state.meta.isTouched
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
							</ReorderableRow>
						))}
						<Box sx={{ display: "flex", justifyContent: "center" }}>
							<AddButton
								label="Add ingredient"
								disabled={disabled}
								onClick={() => {
									arrayField.pushValue(
										createEmptyRecipeIngredient(`new-${newRowCounter.current}`),
									);
									newRowCounter.current += 1;
								}}
							/>
						</Box>
					</Stack>
				)}
			</form.AppField>
		);
	},
});

export { RecipeIngredientFields };
