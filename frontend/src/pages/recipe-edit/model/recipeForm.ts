import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import type {
	IngredientDto,
	RecipeDto,
	RecipeIngredientDto,
	RecipeIngredientWriteRequest,
	RecipeWriteRequest,
} from "home-api";
import type { z } from "zod";
import {
	formatUnit,
	getDefaultIngredientVariant,
	isGenericUnit,
	sortCustomUnits,
	volumeUnitDtoArray,
	weightUnitDtoArray,
} from "@/entities/ingredients";
import { getRecipeLine } from "@/entities/recipes";
import {
	type GroupRowFormValues,
	type IngredientRowFormValues,
	NO_SELECTION,
	type RecipeFormValues,
	type RecipeInstructionFormValues,
	recipeFormSchema,
	type SubRecipeRowFormValues,
} from "@/pages/recipe-edit/model/recipeFormSchema.ts";
import type { SelectFieldItem } from "@/shared/ui/form";

const { fieldContext, formContext } = createFormHookContexts();

const { useAppForm, withForm } = createFormHook({
	fieldComponents: {},
	fieldContext,
	formComponents: {},
	formContext,
});

const createRecipeIngredientRows = (
	recipeIngredients: RecipeIngredientDto[],
): RecipeFormValues["recipeIngredients"] =>
	recipeIngredients.flatMap((recipeIngredient, index) => {
		const line = getRecipeLine(recipeIngredient);
		const key = `saved-${index}`;
		const amount = String(line.amount);
		const { groupName } = recipeIngredient;
		const groupRows: GroupRowFormValues[] =
			groupName !== undefined &&
			groupName !== recipeIngredients[index - 1]?.groupName
				? [{ type: "group", key: `saved-group-${index}`, name: groupName }]
				: [];

		return [
			...groupRows,
			line.type === "subRecipe"
				? {
						type: line.type,
						key,
						subRecipe: { id: line.subRecipe.id, name: line.subRecipe.name },
						amount,
					}
				: {
						type: line.type,
						key,
						ingredient: line.ingredient,
						variantId: line.ingredientVariantId,
						amount,
						unit: line.unit ?? line.customUnitId ?? NO_SELECTION,
					},
		];
	});

const createRecipeFormDefaultValues = (
	recipe?: RecipeDto,
): RecipeFormValues => ({
	name: recipe?.name ?? "",
	portions: String(recipe?.portions ?? 1),
	sourceUrl: recipe?.sourceUrl ?? "",
	favorite: recipe?.favorite ?? false,
	labels: recipe?.labels ?? [],
	recipeIngredients: createRecipeIngredientRows(
		recipe?.recipeIngredients ?? [],
	),
	recipeInstructions: (recipe?.recipeInstructions ?? []).map(
		({ instruction }, index) => ({ key: `saved-${index}`, instruction }),
	),
});

const createEmptyRecipeIngredient = (key: string): IngredientRowFormValues => ({
	type: "ingredient",
	key,
	ingredient: null,
	variantId: NO_SELECTION,
	amount: "",
	unit: NO_SELECTION,
});

const createEmptySubRecipe = (key: string): SubRecipeRowFormValues => ({
	type: "subRecipe",
	key,
	subRecipe: null,
	amount: "",
});

const createEmptyIngredientGroup = (key: string): GroupRowFormValues => ({
	type: "group",
	key,
	name: "",
});

const createEmptyRecipeInstruction = (
	key: string,
): RecipeInstructionFormValues => ({ key, instruction: "" });

// Variants and custom units belong to an ingredient, so neither can be kept when the ingredient changes.
const getIngredientSelection = (
	ingredient: IngredientDto | null,
): Pick<IngredientRowFormValues, "ingredient" | "variantId" | "unit"> => {
	const variant = getDefaultIngredientVariant(
		ingredient?.ingredientVariants ?? [],
	);

	return {
		ingredient,
		variantId: variant?.id ?? NO_SELECTION,
		unit: variant?.unit ?? NO_SELECTION,
	};
};

const createUnitItems = (
	ingredient: IngredientDto | null,
): SelectFieldItem[] => {
	const toItem = (value: string, label: string): SelectFieldItem => ({
		type: "option",
		key: value,
		value,
		label,
	});
	const customUnits = ingredient?.customUnits ?? [];

	return [
		{ type: "group", key: "weight", label: "Weight" },
		...weightUnitDtoArray.map((unit) => toItem(unit, formatUnit(unit) ?? unit)),
		{ type: "group", key: "volume", label: "Volume" },
		...volumeUnitDtoArray.map((unit) => toItem(unit, formatUnit(unit) ?? unit)),
		...(customUnits.length > 0
			? [
					{ type: "group" as const, key: "custom", label: "Custom" },
					...sortCustomUnits(customUnits).map(({ id, name }) =>
						toItem(id, name),
					),
				]
			: []),
	];
};

const recipeFormCompositionOptions = {
	defaultValues: createRecipeFormDefaultValues(),
	validators: {
		onChange: recipeFormSchema,
	},
};

const toRecipeIngredientWriteRequests = (
	rows: z.output<typeof recipeFormSchema>["recipeIngredients"],
): RecipeIngredientWriteRequest[] => {
	const requests: RecipeIngredientWriteRequest[] = [];
	let group: Pick<RecipeIngredientWriteRequest, "groupName"> = {};

	for (const row of rows) {
		if (row.type === "group") {
			group = { groupName: row.name };
		} else if (row.type === "subRecipe") {
			requests.push({
				...group,
				amount: row.amount,
				subRecipeId: row.subRecipe.id,
			});
		} else {
			const { amount, unit, variantId } = row;
			requests.push({
				...group,
				amount,
				ingredientVariantId: variantId,
				...(isGenericUnit(unit) ? { unit } : { customUnitId: unit }),
			});
		}
	}

	return requests;
};

const toRecipeWriteRequest = (values: RecipeFormValues): RecipeWriteRequest => {
	const parsedValue = recipeFormSchema.parse(values);

	return {
		name: parsedValue.name,
		portions: parsedValue.portions,
		sourceUrl: parsedValue.sourceUrl,
		favorite: parsedValue.favorite,
		labels: parsedValue.labels,
		recipeIngredients: toRecipeIngredientWriteRequests(
			parsedValue.recipeIngredients,
		),
		recipeInstructions: parsedValue.recipeInstructions.map(
			({ instruction }) => ({ instruction }),
		),
	};
};

export {
	createEmptyIngredientGroup,
	createEmptyRecipeIngredient,
	createEmptyRecipeInstruction,
	createEmptySubRecipe,
	createRecipeFormDefaultValues,
	createUnitItems,
	getIngredientSelection,
	recipeFormCompositionOptions,
	toRecipeWriteRequest,
	useAppForm,
	withForm,
};
