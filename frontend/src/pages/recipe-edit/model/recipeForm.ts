import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import type { IngredientDto, RecipeDto, RecipeWriteRequest } from "home-api";
import {
	formatUnit,
	getDefaultIngredientVariant,
	isGenericUnit,
	sortCustomUnits,
	volumeUnitDtoArray,
	weightUnitDtoArray,
} from "@/entities/ingredients";
import {
	NO_SELECTION,
	type RecipeFormValues,
	type RecipeIngredientFormValues,
	type RecipeInstructionFormValues,
	recipeFormSchema,
} from "@/pages/recipe-edit/model/recipeFormSchema.ts";
import type { SelectFieldItem } from "@/shared/ui/form";

const { fieldContext, formContext } = createFormHookContexts();

const { useAppForm, withForm } = createFormHook({
	fieldComponents: {},
	fieldContext,
	formComponents: {},
	formContext,
});

const createRecipeFormDefaultValues = (
	recipe?: RecipeDto,
): RecipeFormValues => ({
	name: recipe?.name ?? "",
	portions: String(recipe?.portions ?? 1),
	favorite: recipe?.favorite ?? false,
	recipeIngredients: (recipe?.recipeIngredients ?? []).map(
		(recipeIngredient, index) => ({
			key: `saved-${index}`,
			ingredient: recipeIngredient.ingredient,
			variantId: recipeIngredient.ingredientVariantId,
			amount: String(recipeIngredient.amount),
			unit:
				recipeIngredient.unit ?? recipeIngredient.customUnitId ?? NO_SELECTION,
		}),
	),
	recipeInstructions: (recipe?.recipeInstructions ?? []).map(
		({ instruction }, index) => ({ key: `saved-${index}`, instruction }),
	),
});

const createEmptyRecipeIngredient = (
	key: string,
): RecipeIngredientFormValues => ({
	key,
	ingredient: null,
	variantId: NO_SELECTION,
	amount: "",
	unit: NO_SELECTION,
});

const createEmptyRecipeInstruction = (
	key: string,
): RecipeInstructionFormValues => ({ key, instruction: "" });

// Variants and custom units belong to an ingredient, so neither can be kept when the ingredient changes.
const getIngredientSelection = (
	ingredient: IngredientDto | null,
): Pick<RecipeIngredientFormValues, "ingredient" | "variantId" | "unit"> => {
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

const toRecipeWriteRequest = (values: RecipeFormValues): RecipeWriteRequest => {
	const parsedValue = recipeFormSchema.parse(values);

	return {
		name: parsedValue.name,
		portions: parsedValue.portions,
		favorite: parsedValue.favorite,
		recipeIngredients: parsedValue.recipeIngredients.map(
			({ amount, unit, variantId }) => ({
				amount,
				ingredientVariantId: variantId,
				...(isGenericUnit(unit) ? { unit } : { customUnitId: unit }),
			}),
		),
		recipeInstructions: parsedValue.recipeInstructions.map(
			({ instruction }) => ({ instruction }),
		),
	};
};

export {
	createEmptyRecipeIngredient,
	createEmptyRecipeInstruction,
	createRecipeFormDefaultValues,
	createUnitItems,
	getIngredientSelection,
	recipeFormCompositionOptions,
	toRecipeWriteRequest,
	useAppForm,
	withForm,
};
