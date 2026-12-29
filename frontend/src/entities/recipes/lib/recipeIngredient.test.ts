import { describe, expect, test } from "vitest";
import {
	containsRecipe,
	getRecipeIngredientDetail,
	getRecipeLine,
	getSubRecipeDetail,
} from "@/entities/recipes/lib/recipeIngredient.ts";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeIngredientFactory,
	subRecipeFactory,
} from "@/shared/testing";

describe("getRecipeIngredientDetail", () => {
	test("scales the amount and formats a generic unit", () => {
		// given
		const recipeIngredient = recipeIngredientFactory.build({
			amount: 100,
			unit: "GRAM",
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 1.5);

		// then
		expect(detail).toMatchObject({
			amount: 150,
			unit: "GRAM",
			formattedAmount: "150 g",
		});
		expect(detail.formattedConvertedAmount).toBeUndefined();
	});

	test("converts the scaled amount of a custom unit", () => {
		// given
		const customUnit = customUnitFactory.build({
			name: "medium",
			customUnitToConversionUnitFactor: 60,
			conversionUnit: "GRAM",
		});
		const recipeIngredient = recipeIngredientFactory.build({
			amount: 2,
			customUnitId: customUnit.id,
			ingredient: ingredientFactory.build({ customUnits: [customUnit] }),
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 1.5);

		// then
		expect(detail).toMatchObject({
			formattedAmount: "3 medium",
			formattedConvertedAmount: "180 g",
		});
	});

	test.each([
		{ customUnitToConversionUnitFactor: undefined },
		{ customUnitToConversionUnitFactor: 0 },
		{ conversionUnit: undefined },
	])("omits the converted amount for an unusable conversion %o", (params) => {
		// given
		const customUnit = { ...customUnitFactory.build(), ...params };
		const recipeIngredient = recipeIngredientFactory.build({
			customUnitId: customUnit.id,
			ingredient: ingredientFactory.build({ customUnits: [customUnit] }),
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 1);

		// then
		expect(detail.formattedConvertedAmount).toBeUndefined();
	});

	test("resolves a custom unit to its name", () => {
		// given
		const customUnit = customUnitFactory.build({ name: "Can" });
		const recipeIngredient = recipeIngredientFactory.build({
			amount: 1,
			customUnitId: customUnit.id,
			ingredient: ingredientFactory.build({
				customUnits: [customUnitFactory.build(), customUnit],
			}),
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 2);

		// then
		expect(detail).toMatchObject({ unit: "Can", formattedAmount: "2 Can" });
	});

	test("shows the bare amount for an unknown custom unit", () => {
		// given
		const recipeIngredient = recipeIngredientFactory.build({
			amount: 3,
			customUnitId: "unknown-id",
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 1);

		// then
		expect(detail.unit).toBeUndefined();
		expect(detail.formattedAmount).toBe("3");
	});

	test("describes the variant of the recipe instead of the default variant", () => {
		// given
		const variants = [
			ingredientVariantFactory.build({
				description: "Raw",
				defaultVariant: true,
			}),
			ingredientVariantFactory.build({ description: "Cooked" }),
		];
		const recipeIngredient = recipeIngredientFactory.build({
			ingredientVariantId: variants[1].id,
			ingredient: ingredientFactory.build({ ingredientVariants: variants }),
		});

		// when
		const detail = getRecipeIngredientDetail(recipeIngredient, 1);

		// then
		expect(detail.variantDescription).toBe("Cooked");
	});
});

describe("getRecipeLine", () => {
	test("distinguishes ingredients and sub-recipes", () => {
		// given
		const recipeIngredient = recipeIngredientFactory.build();
		const subRecipe = subRecipeFactory.build();

		// then
		expect(getRecipeLine(recipeIngredient)).toEqual({
			type: "ingredient",
			...recipeIngredient,
		});
		expect(getRecipeLine({ amount: 2, subRecipe })).toEqual({
			type: "subRecipe",
			amount: 2,
			subRecipe,
		});
	});

	test("rejects a line that is neither", () => {
		expect(() => getRecipeLine({ amount: 1 })).toThrow();
	});
});

describe("getSubRecipeDetail", () => {
	test.each([
		{ amount: 2, scale: 0.5, portions: 1, formattedAmount: "1 portion" },
		{ amount: 1, scale: 2.5, portions: 2.5, formattedAmount: "2.5 portions" },
		{
			amount: 1,
			scale: 1 / 3,
			portions: 1 / 3,
			formattedAmount: "0.33 portions",
		},
	])(
		"scales $amount by $scale to $formattedAmount",
		({ amount, scale, portions, formattedAmount }) => {
			expect(
				getSubRecipeDetail(
					{ amount, subRecipe: subRecipeFactory.build() },
					scale,
				),
			).toEqual({ portions, formattedAmount });
		},
	);
});

describe("containsRecipe", () => {
	test("finds the recipe itself and nested sub-recipes", () => {
		// given
		const stock = subRecipeFactory.build();
		const sauce = subRecipeFactory.build({
			recipeIngredients: [{ amount: 1, subRecipe: stock }],
		});
		const lasagne = subRecipeFactory.build({
			recipeIngredients: [
				recipeIngredientFactory.build(),
				{ amount: 1, subRecipe: sauce },
			],
		});

		// then
		expect(containsRecipe(lasagne, lasagne.id)).toBe(true);
		expect(containsRecipe(lasagne, stock.id)).toBe(true);
		expect(containsRecipe(stock, lasagne.id)).toBe(false);
	});
});
