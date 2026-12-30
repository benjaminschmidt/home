import { z } from "zod";

const NO_VARIANT_UNIT = "";

const optionalNonNegativeNumberSchema = z
	.string()
	.transform((draftValue, context) => {
		const trimmedValue = draftValue.trim();
		if (trimmedValue === "") return undefined;

		const value = Number(trimmedValue);
		if (!Number.isFinite(value) || value < 0) {
			context.addIssue({
				code: "custom",
				message: "Must be a number greater than or equal to 0",
			});
			return z.NEVER;
		}

		return value;
	});

const optionalPositiveNumberSchema = z
	.string()
	.transform((draftValue, context) => {
		const trimmedValue = draftValue.trim();
		if (trimmedValue === "") return undefined;

		const value = Number(trimmedValue);
		if (!Number.isFinite(value) || value <= 0) {
			context.addIssue({
				code: "custom",
				message: "Must be a number greater than 0",
			});
			return z.NEVER;
		}

		return value;
	});

// Matches the constraints of the API.
const optionalShopUrlSchema = z
	.string()
	.trim()
	.max(2048, "Must be at most 2048 characters")
	.regex(
		/^(https?:\/\/\S+)?$/,
		"Must be a link starting with http:// or https://",
	)
	.transform((shopUrl) => (shopUrl === "" ? undefined : shopUrl));

const ingredientVariantFormSchema = z.object({
	description: z.string().trim().min(1, "Description is required"),
	shopUrl: optionalShopUrlSchema,
	unit: z.string(),
	servingSize: optionalPositiveNumberSchema,
	calories: optionalNonNegativeNumberSchema,
	carbohydrate: optionalNonNegativeNumberSchema,
	fat: optionalNonNegativeNumberSchema,
	protein: optionalNonNegativeNumberSchema,
	saturatedFat: optionalNonNegativeNumberSchema,
	sodium: optionalNonNegativeNumberSchema,
	sugar: optionalNonNegativeNumberSchema,
});

type IngredientVariantFormValues = z.input<typeof ingredientVariantFormSchema>;

export type { IngredientVariantFormValues };
export { ingredientVariantFormSchema, NO_VARIANT_UNIT };
