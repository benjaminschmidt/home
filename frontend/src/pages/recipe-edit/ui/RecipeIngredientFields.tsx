import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useSelector } from "@tanstack/react-form";
import { Fragment, useEffect, useRef } from "react";
import { getIngredientVariantOptions } from "@/entities/ingredients";
import {
	getGroupMoves,
	getRowNumber,
	getSectionEnd,
} from "@/pages/recipe-edit/model/ingredientGroupRows.ts";
import {
	createEmptyIngredientGroup,
	createEmptyRecipeIngredient,
	createEmptySubRecipe,
	createUnitItems,
	getIngredientSelection,
	recipeFormCompositionOptions,
	withForm,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { EMPTY_GROUP_MESSAGE } from "@/pages/recipe-edit/model/recipeFormSchema.ts";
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

const GroupRowFields = withForm({
	...recipeFormCompositionOptions,
	props: rowPropsDefault,
	render: ({ form, disabled, index }) => (
		<form.AppField name={`recipeIngredients[${index}].name`}>
			{(field) => (
				<TextField
					disabled={disabled}
					label="Group name"
					value={field.state.value}
					handleBlur={field.handleBlur}
					handleChange={field.handleChange}
					errorMessage={
						field.state.meta.isTouched
							? // Shown below the group instead, even before the field is touched.
								field.state.meta.errors.find(
									(error) => error?.message !== EMPTY_GROUP_MESSAGE,
								)?.message
							: undefined
					}
				/>
			)}
		</form.AppField>
	),
});

type AddLineButtonsProps = {
	label: string;
	disabled: boolean;
	onAddIngredient: () => void;
	onAddSubRecipe: () => void;
};

const AddLineButtons = ({
	label,
	disabled,
	onAddIngredient,
	onAddSubRecipe,
}: AddLineButtonsProps) => (
	<Box
		role="group"
		aria-label={label}
		sx={{ display: "flex", justifyContent: "center", gap: 1 }}
	>
		<Button
			startIcon={<AddIcon />}
			disabled={disabled}
			onClick={onAddIngredient}
		>
			Add ingredient
		</Button>
		<Button
			startIcon={<AddIcon />}
			disabled={disabled}
			onClick={onAddSubRecipe}
		>
			Add recipe
		</Button>
	</Box>
);

const rowLabels = {
	ingredient: "Ingredient",
	subRecipe: "Recipe",
	group: "Group",
};

// All fields that a row of any type can have.
const rowFieldNames = [
	"ingredient",
	"variantId",
	"unit",
	"subRecipe",
	"name",
	"amount",
] as const;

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

		// Fields clear the errors of their previous index when their row moves, so they have to be determined again.
		const rowKeys = useSelector(form.store, (state) =>
			state.values.recipeIngredients.map(({ key }) => key).join(),
		);
		const validatedRowKeys = useRef(rowKeys);
		useEffect(() => {
			if (validatedRowKeys.current === rowKeys) return;
			validatedRowKeys.current = rowKeys;
			form.validate("change");
		}, [form, rowKeys]);

		return (
			<form.AppField name="recipeIngredients" mode="array">
				{(arrayField) => {
					const rows = arrayField.state.value;
					// When rows change their index, the form only keeps the touched state and errors of fields that are
					// known at the new index, and expects them to be known in the order of the rows. Rows of different
					// types have different fields, so all of them are registered before the rows are mounted.
					const registerRow = (index: number) => {
						for (const name of rowFieldNames) {
							form.getFieldInfo(`recipeIngredients[${index}].${name}`);
						}
					};
					rows.forEach((_, index) => {
						registerRow(index);
					});
					const insertRow = (index: number, row: (typeof rows)[number]) => {
						registerRow(rows.length);
						// Validating the array would mark the new row as touched and show its errors immediately.
						arrayField.insertValue(index, row, { dontValidate: true });
					};
					const groupCount = rows.filter(({ type }) => type === "group").length;

					const moveGroup = (index: number, direction: "up" | "down") => {
						for (const { from, to } of getGroupMoves(rows, index, direction)) {
							arrayField.moveValue(from, to);
						}
					};
					const renderAddLineButtons = (label: string, index: number) => (
						<AddLineButtons
							label={label}
							disabled={disabled}
							onAddIngredient={() =>
								insertRow(index, createEmptyRecipeIngredient(createRowKey()))
							}
							onAddSubRecipe={() =>
								insertRow(index, createEmptySubRecipe(createRowKey()))
							}
						/>
					);

					return (
						<Stack spacing={3}>
							{rows.length === 0 && (
								<>
									<Typography variant="body2" sx={{ color: "text.secondary" }}>
										No ingredients yet.
									</Typography>
									{renderAddLineButtons("Add without group", 0)}
								</>
							)}
							{rows.map(({ key, type }, index) => {
								const isGroup = type === "group";
								const sectionEnd = getSectionEnd(rows, index);
								const groupNumber = rows
									.slice(0, index + 1)
									.filter((row) => row.type === "group").length;

								return (
									<Fragment key={key}>
										{isGroup && index > 0 && <Divider />}
										<ReorderableRow
											label={rowLabels[type]}
											number={getRowNumber(rows, index)}
											index={index}
											count={rows.length}
											canMoveUp={isGroup ? groupNumber > 1 : undefined}
											canMoveDown={
												isGroup ? groupNumber < groupCount : undefined
											}
											disabled={disabled}
											onMove={(from, to) =>
												isGroup
													? moveGroup(from, to < from ? "up" : "down")
													: arrayField.moveValue(from, to)
											}
											onRemove={(removedIndex) =>
												arrayField.removeValue(removedIndex)
											}
										>
											{type === "ingredient" && (
												<IngredientRowFields
													form={form}
													disabled={disabled}
													index={index}
												/>
											)}
											{type === "subRecipe" && (
												<SubRecipeRowFields
													form={form}
													disabled={disabled}
													index={index}
													recipeId={recipeId}
												/>
											)}
											{isGroup && (
												<GroupRowFields
													form={form}
													disabled={disabled}
													index={index}
												/>
											)}
										</ReorderableRow>
										{isGroup && sectionEnd === index + 1 && (
											<Typography
												variant="body2"
												sx={{ color: "text.secondary" }}
											>
												{EMPTY_GROUP_MESSAGE}
											</Typography>
										)}
										{sectionEnd === index + 1 &&
											renderAddLineButtons(
												groupNumber === 0
													? "Add without group"
													: `Add to group ${groupNumber}`,
												sectionEnd,
											)}
									</Fragment>
								);
							})}
							<Divider />
							<Box sx={{ display: "flex", justifyContent: "center" }}>
								<Button
									startIcon={<AddIcon />}
									disabled={disabled}
									onClick={() =>
										arrayField.pushValue(
											createEmptyIngredientGroup(createRowKey()),
										)
									}
								>
									Add group
								</Button>
							</Box>
						</Stack>
					);
				}}
			</form.AppField>
		);
	},
});

export { RecipeIngredientFields };
