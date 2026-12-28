import { describe, expect, test } from "vitest";
import {
	createEmptyRecipeIngredient,
	createRecipeFormDefaultValues,
	createUnitItems,
	getIngredientSelection,
	toRecipeWriteRequest,
} from "@/pages/recipe-edit/model/recipeForm.ts";
import { recipeFormSchema } from "@/pages/recipe-edit/model/recipeFormSchema.ts";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeFactory,
	recipeIngredientFactory,
} from "@/shared/testing";

describe("toRecipeWriteRequest", () => {
	test("keeps the order and sends exactly one kind of unit without the row keys", () => {
		// given
		const customUnit = customUnitFactory.build();
		const first = recipeIngredientFactory.build({ amount: 1.5, unit: "GRAM" });
		const second = recipeIngredientFactory.build({
			amount: 2,
			customUnitId: customUnit.id,
			ingredient: { customUnits: [customUnit] },
		});
		const recipe = recipeFactory.build({
			name: " Soup ",
			portions: 4,
			favorite: true,
			recipeIngredients: [first, second],
			recipeInstructions: [{ instruction: " Chop " }, { instruction: "Boil" }],
		});

		// when
		const request = toRecipeWriteRequest(createRecipeFormDefaultValues(recipe));

		// then
		expect(request).toStrictEqual({
			name: "Soup",
			portions: 4,
			favorite: true,
			recipeIngredients: [
				{
					amount: 1.5,
					unit: "GRAM",
					ingredientVariantId: first.ingredientVariantId,
				},
				{
					amount: 2,
					customUnitId: customUnit.id,
					ingredientVariantId: second.ingredientVariantId,
				},
			],
			recipeInstructions: [{ instruction: "Chop" }, { instruction: "Boil" }],
		});
	});
});

describe("recipeFormSchema", () => {
	const validValues = { ...createRecipeFormDefaultValues(), name: "Soup" };

	test("accepts a recipe without ingredients and instructions", () => {
		expect(recipeFormSchema.safeParse(validValues).success).toBe(true);
	});

	test.each(["", "0", "-1", "1.5", "abc"])(
		"rejects %j portions",
		(portions) => {
			expect(
				recipeFormSchema.safeParse({ ...validValues, portions }).success,
			).toBe(false);
		},
	);

	test("rejects empty rows", () => {
		// when
		const result = recipeFormSchema.safeParse({
			...validValues,
			recipeIngredients: [createEmptyRecipeIngredient("new-0")],
			recipeInstructions: [{ key: "new-0", instruction: " " }],
		});

		// then
		expect(result.error?.issues.map(({ path }) => path.join("."))).toEqual([
			"recipeIngredients.0.ingredient",
			"recipeIngredients.0.variantId",
			"recipeIngredients.0.amount",
			"recipeIngredients.0.unit",
			"recipeInstructions.0.instruction",
		]);
	});
});

describe("getIngredientSelection", () => {
	test("selects the default variant and its unit", () => {
		// given
		const defaultVariant = ingredientVariantFactory.build({
			defaultVariant: true,
			unit: "MILLILITER",
		});
		const ingredient = ingredientFactory.build({
			ingredientVariants: [ingredientVariantFactory.build(), defaultVariant],
		});

		// then
		expect(getIngredientSelection(ingredient)).toEqual({
			ingredient,
			variantId: defaultVariant.id,
			unit: "MILLILITER",
		});
	});

	test("clears the variant and unit without an ingredient", () => {
		expect(getIngredientSelection(null)).toEqual({
			ingredient: null,
			variantId: "",
			unit: "",
		});
	});
});

describe("createUnitItems", () => {
	test("offers custom units even if they cannot be converted", () => {
		// given
		const customUnit = customUnitFactory.build({
			name: "Slice",
			conversionUnit: undefined,
			customUnitToConversionUnitFactor: undefined,
		});
		const ingredient = ingredientFactory.build({ customUnits: [customUnit] });

		// then
		expect(createUnitItems(ingredient)).toContainEqual({
			type: "option",
			key: customUnit.id,
			value: customUnit.id,
			label: "Slice",
		});
	});
});
