import type { IngredientDto, SubRecipeDto } from "home-api";
import { z } from "zod";
import { optionalUrlSchema } from "@/shared/lib/optionalUrlSchema.ts";

const NO_SELECTION = "";
const MAX_LABEL_LENGTH = 50;
const MAX_GROUP_NAME_LENGTH = 100;
const EMPTY_GROUP_MESSAGE = "No ingredients in this group yet.";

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

// The heading of a group. The rows up to the next heading belong to the group.
const groupRowSchema = z.object({
	type: z.literal("group"),
	key: z.string(),
	name: z
		.string()
		.trim()
		.min(1, "Group name is required")
		.max(
			MAX_GROUP_NAME_LENGTH,
			`Must have at most ${MAX_GROUP_NAME_LENGTH} characters`,
		),
});

const recipeIngredientsSchema = z
	.array(
		z.discriminatedUnion("type", [
			ingredientRowSchema,
			subRecipeRowSchema,
			groupRowSchema,
		]),
	)
	.superRefine((rows, context) => {
		const names = new Set<string>();
		for (const [index, row] of rows.entries()) {
			if (row.type !== "group") continue;

			const addIssue = (message: string) =>
				context.addIssue({ code: "custom", path: [index, "name"], message });
			if (names.has(row.name)) addIssue("Group name is already used");
			names.add(row.name);
			// The API only knows groups by their ingredients, so an empty group would get lost.
			if ((rows[index + 1]?.type ?? "group") === "group")
				addIssue(EMPTY_GROUP_MESSAGE);
		}
	});

const recipeInstructionSchema = z.object({
	key: z.string(),
	instruction: z.string().trim().min(1, "Instruction is required"),
});

const recipeFormSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	portions: portionsSchema,
	sourceUrl: optionalUrlSchema,
	favorite: z.boolean(),
	labels: z.array(z.string().trim().min(1).max(MAX_LABEL_LENGTH)),
	recipeIngredients: recipeIngredientsSchema,
	recipeInstructions: z.array(recipeInstructionSchema),
});

type RecipeFormValues = z.input<typeof recipeFormSchema>;
type IngredientRowFormValues = z.input<typeof ingredientRowSchema>;
type SubRecipeRowFormValues = z.input<typeof subRecipeRowSchema>;
type GroupRowFormValues = z.input<typeof groupRowSchema>;
type RecipeInstructionFormValues =
	RecipeFormValues["recipeInstructions"][number];

export type {
	GroupRowFormValues,
	IngredientRowFormValues,
	PickedRecipe,
	RecipeFormValues,
	RecipeInstructionFormValues,
	SubRecipeRowFormValues,
};
export {
	EMPTY_GROUP_MESSAGE,
	MAX_LABEL_LENGTH,
	NO_SELECTION,
	recipeFormSchema,
};
