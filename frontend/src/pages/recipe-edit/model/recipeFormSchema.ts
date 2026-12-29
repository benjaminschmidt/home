import type { IngredientDto, SubRecipeDto } from "home-api";
import { z } from "zod";

const NO_SELECTION = "";
const MAX_LABEL_LENGTH = 50;

const portionsSchema = z.string().transform((draftPortions, context) => {
	const portions = Number(draftPortions.trim());
	if (!Number.isSafeInteger(portions) || portions <= 0) {
		context.addIssue({
			code: "custom",
			message: "Portions must be a whole number greater than 0",
		});
		return z.NEVER;
	}

	return portions;
});

const amountSchema = z.string().transform((draftAmount, context) => {
	const amount = Number(draftAmount.trim());
	if (!Number.isFinite(amount) || amount <= 0) {
		context.addIssue({
			code: "custom",
			message: "Must be a number greater than 0",
		});
		return z.NEVER;
	}

	return amount;
});

const ingredientRowSchema = z.object({
	type: z.literal("ingredient"),
	key: z.string(),
	ingredient: z
		.custom<IngredientDto>()
		.nullable()
		.refine((ingredient) => ingredient !== null, "Ingredient is required"),
	variantId: z.string().min(1, "Variant is required"),
	amount: amountSchema,
	unit: z.string().min(1, "Unit is required"),
});

// Only what the form needs, because its field paths cannot be derived from the recursive SubRecipeDto.
type PickedRecipe = Pick<SubRecipeDto, "id" | "name">;

const subRecipeRowSchema = z.object({
	type: z.literal("subRecipe"),
	key: z.string(),
	subRecipe: z
		.custom<PickedRecipe>()
		.nullable()
		.refine((subRecipe) => subRecipe !== null, "Recipe is required"),
	amount: amountSchema,
});

const recipeIngredientSchema = z.discriminatedUnion("type", [
	ingredientRowSchema,
	subRecipeRowSchema,
]);

const recipeInstructionSchema = z.object({
	key: z.string(),
	instruction: z.string().trim().min(1, "Instruction is required"),
});

const recipeFormSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	portions: portionsSchema,
	favorite: z.boolean(),
	labels: z.array(z.string().trim().min(1).max(MAX_LABEL_LENGTH)),
	recipeIngredients: z.array(recipeIngredientSchema),
	recipeInstructions: z.array(recipeInstructionSchema),
});

type RecipeFormValues = z.input<typeof recipeFormSchema>;
type IngredientRowFormValues = z.input<typeof ingredientRowSchema>;
type SubRecipeRowFormValues = z.input<typeof subRecipeRowSchema>;
type RecipeInstructionFormValues =
	RecipeFormValues["recipeInstructions"][number];

export type {
	IngredientRowFormValues,
	PickedRecipe,
	RecipeFormValues,
	RecipeInstructionFormValues,
	SubRecipeRowFormValues,
};
export { MAX_LABEL_LENGTH, NO_SELECTION, recipeFormSchema };
