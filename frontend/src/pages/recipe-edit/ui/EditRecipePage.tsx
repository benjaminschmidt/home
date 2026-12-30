import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import { useSelector } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RecipeDto } from "home-api";
import { type ReactNode, useRef, useState } from "react";
import {
	createDeleteRecipeMutationOptions,
	createRecipeMutationOptions,
	createUpdateRecipeMutationOptions,
} from "@/entities/recipes";
import {
	createRecipeFormDefaultValues,
	toRecipeWriteRequest,
	useAppForm,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { recipeFormSchema } from "@/pages/recipe-edit/model/recipeFormSchema.ts";
import { DeleteRecipeDialog } from "@/pages/recipe-edit/ui/DeleteRecipeDialog.tsx";
import { RecipeIngredientFields } from "@/pages/recipe-edit/ui/RecipeIngredientFields.tsx";
import { RecipeInstructionFields } from "@/pages/recipe-edit/ui/RecipeInstructionFields.tsx";
import { RecipeLabelsField } from "@/pages/recipe-edit/ui/RecipeLabelsField.tsx";
import { CardHeader } from "@/shared/ui/card";
import { FormActions, TextField } from "@/shared/ui/form";

type EditRecipePageProps = {
	onCancel: () => void;
} & (
	| {
			mode: "edit";
			recipeDto: RecipeDto;
			onDeleted: () => void;
	  }
	| {
			mode: "create";
			onCreated: (recipeDto: RecipeDto) => void;
	  }
);

type SectionProps = {
	title: string;
	children: ReactNode;
};

const Section = ({ title, children }: SectionProps) => (
	<Card
		component="section"
		aria-label={title}
		variant="outlined"
		sx={{ overflow: "hidden", width: "100%" }}
	>
		<CardHeader title={title} />
		<CardContent sx={{ pt: { xs: 1.5, sm: 2 }, px: { xs: 1.5, sm: 2 } }}>
			{children}
		</CardContent>
	</Card>
);

const EditRecipePageContent = (props: EditRecipePageProps) => {
	const queryClient = useQueryClient();
	const createMutation = useMutation(createRecipeMutationOptions(queryClient));
	const updateMutation = useMutation(
		createUpdateRecipeMutationOptions(queryClient),
	);
	const deleteMutation = useMutation(
		createDeleteRecipeMutationOptions(queryClient),
	);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const activeMutation =
		props.mode === "create" ? createMutation : updateMutation;
	const recipeDto = props.mode === "edit" ? props.recipeDto : undefined;
	// Kept in a ref, so that a background refetch does not overwrite unsaved changes.
	const formBaseline = useRef(createRecipeFormDefaultValues(recipeDto));

	const form = useAppForm({
		defaultValues: formBaseline.current,
		validators: {
			onChange: recipeFormSchema,
		},
		onSubmit: async ({ formApi, value }) => {
			const recipeWriteRequest = toRecipeWriteRequest(value);

			if (props.mode === "create") {
				props.onCreated(await createMutation.mutateAsync(recipeWriteRequest));
				return;
			}

			const updatedRecipeDto = await updateMutation.mutateAsync({
				recipeId: props.recipeDto.id,
				recipeWriteRequest,
			});
			formBaseline.current = createRecipeFormDefaultValues(updatedRecipeDto);
			formApi.reset(formBaseline.current);
		},
	});

	const hasUnsavedChanges = useSelector(
		form.store,
		(state) => !state.isDefaultValue,
	);
	const canSubmit = useSelector(form.store, (state) => state.canSubmit);
	const isSubmitting = activeMutation.isPending || deleteMutation.isPending;

	const handleSave = async () => {
		try {
			await form.handleSubmit();
		} catch {
			// The error is shown from the state of the mutation.
		}
	};

	const handleDiscard = () => {
		activeMutation.reset();
		form.reset(formBaseline.current);
	};

	return (
		<>
			<Box sx={{ mx: "auto", width: "100%", maxWidth: 640 }}>
				<Stack spacing={3}>
					<FormActions
						canSave={hasUnsavedChanges && canSubmit}
						errorMessage={activeMutation.error?.message}
						hasUnsavedChanges={hasUnsavedChanges}
						isSubmitting={isSubmitting}
						onCancel={props.onCancel}
						onDelete={
							props.mode === "edit"
								? () => {
										deleteMutation.reset();
										setDeleteDialogOpen(true);
									}
								: undefined
						}
						onDiscard={handleDiscard}
						onSave={() => void handleSave()}
					/>

					<Section title="Recipe">
						<Stack spacing={3}>
							<form.AppField name="name">
								{(field) => (
									<TextField
										disabled={isSubmitting}
										label="Name"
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
							<form.AppField name="portions">
								{(field) => (
									<TextField
										disabled={isSubmitting}
										label="Portions"
										inputMode="numeric"
										value={field.state.value}
										handleBlur={field.handleBlur}
										handleChange={field.handleChange}
										errorMessage={field.state.meta.errors[0]?.message}
									/>
								)}
							</form.AppField>
							<form.AppField name="sourceUrl">
								{(field) => (
									<TextField
										disabled={isSubmitting}
										label="Source link"
										inputMode="url"
										value={field.state.value}
										handleBlur={field.handleBlur}
										handleChange={field.handleChange}
										errorMessage={field.state.meta.errors[0]?.message}
									/>
								)}
							</form.AppField>
							<form.AppField name="labels">
								{(field) => (
									<RecipeLabelsField
										disabled={isSubmitting}
										labels={field.state.value}
										onBlur={field.handleBlur}
										onLabelsChange={field.handleChange}
									/>
								)}
							</form.AppField>
							<form.AppField name="favorite">
								{(field) => (
									<FormControlLabel
										disabled={isSubmitting}
										label="Favorite"
										control={
											<Switch
												checked={field.state.value}
												onBlur={field.handleBlur}
												onChange={(_, checked) => field.handleChange(checked)}
											/>
										}
									/>
								)}
							</form.AppField>
						</Stack>
					</Section>

					<Section title="Ingredients">
						<RecipeIngredientFields
							form={form}
							disabled={isSubmitting}
							recipeId={recipeDto?.id}
						/>
					</Section>

					<Section title="Instructions">
						<RecipeInstructionFields form={form} disabled={isSubmitting} />
					</Section>
				</Stack>
			</Box>
			{props.mode === "edit" && (
				<DeleteRecipeDialog
					recipeName={props.recipeDto.name}
					open={deleteDialogOpen}
					isDeleting={deleteMutation.isPending}
					errorMessage={deleteMutation.error?.message}
					onCancel={() => setDeleteDialogOpen(false)}
					onConfirm={() =>
						deleteMutation.mutate(props.recipeDto.id, {
							onSuccess: props.onDeleted,
						})
					}
				/>
			)}
		</>
	);
};

const EditRecipePage = (props: EditRecipePageProps) => {
	const editorKey = props.mode === "edit" ? props.recipeDto.id : "create";

	return <EditRecipePageContent key={editorKey} {...props} />;
};

export { EditRecipePage };
