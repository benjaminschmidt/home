import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef } from "react";
import {
	createEmptyRecipeInstruction,
	recipeFormCompositionOptions,
	withForm,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { AddButton } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/form";
import { ReorderableRow } from "@/shared/ui/list";

const RecipeInstructionFields = withForm({
	...recipeFormCompositionOptions,
	props: {
		disabled: false,
	},
	render: function Render({ form, disabled }) {
		const newRowCounter = useRef(0);

		return (
			<form.AppField name="recipeInstructions" mode="array">
				{(arrayField) => (
					<Stack spacing={3}>
						{arrayField.state.value.length === 0 && (
							<Typography variant="body2" sx={{ color: "text.secondary" }}>
								No instructions yet.
							</Typography>
						)}
						{arrayField.state.value.map(({ key }, index) => (
							<ReorderableRow
								key={key}
								label="Step"
								index={index}
								count={arrayField.state.value.length}
								disabled={disabled}
								onMove={(from, to) => arrayField.moveValue(from, to)}
								onRemove={(removedIndex) =>
									arrayField.removeValue(removedIndex)
								}
							>
								<form.AppField
									name={`recipeInstructions[${index}].instruction`}
								>
									{(field) => (
										<TextField
											disabled={disabled}
											label="Instruction"
											multiline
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
							</ReorderableRow>
						))}
						<Box sx={{ display: "flex", justifyContent: "center" }}>
							<AddButton
								label="Add step"
								disabled={disabled}
								onClick={() => {
									arrayField.pushValue(
										createEmptyRecipeInstruction(
											`new-${newRowCounter.current}`,
										),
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

export { RecipeInstructionFields };
