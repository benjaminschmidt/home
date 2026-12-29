import type { IngredientDto, IngredientVariantDto } from "home-api";
import { describe, expect, test } from "vitest";
import { getRecipeNutritionPerPortion } from "@/entities/recipes/lib/nutrition.ts";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeFactory,
	recipeIngredientFactory,
	subRecipeFactory,
} from "@/shared/testing";

const buildIngredient = (
	variant: Partial<IngredientVariantDto>,
	ingredient: Partial<IngredientDto> = {},
) =>
	ingredientFactory.build({
		ingredientVariants: [
			ingredientVariantFactory.build({
				servingSize: 100,
				unit: "GRAM",
				...variant,
			}),
		],
		...ingredient,
	});

describe("getRecipeNutritionPerPortion", () => {
	test("sums the converted ingredients and divides by the portions", () => {
		// given
		const recipe = recipeFactory.build({
			portions: 4,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 1,
					unit: "KILOGRAM",
					ingredient: buildIngredient({ calories: 200, protein: 20 }),
				}),
				recipeIngredientFactory.build({
					amount: 50,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 80, protein: 0 }),
				}),
			],
		});

		// when
		const { nutrition, incompleteFields } =
			getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(510);
		expect(nutrition.protein).toBeCloseTo(50);
		expect(incompleteFields.has("calories")).toBe(false);
		expect(incompleteFields.has("protein")).toBe(false);
	});

	test("resolves custom units by id", () => {
		// given
		const customUnit = customUnitFactory.build({
			name: "Can",
			conversionUnit: "GRAM",
			customUnitToConversionUnitFactor: 400,
		});
		const recipe = recipeFactory.build({
			portions: 2,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 1.5,
					customUnitId: customUnit.id,
					ingredient: buildIngredient(
						{ calories: 100 },
						{ customUnits: [customUnitFactory.build(), customUnit] },
					),
				}),
			],
		});

		// when
		const { nutrition } = getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(300);
	});

	test("uses the variant of the recipe instead of the default variant", () => {
		// given
		const variants = [
			ingredientVariantFactory.build({
				defaultVariant: true,
				servingSize: 100,
				unit: "GRAM",
				calories: 100,
			}),
			ingredientVariantFactory.build({
				servingSize: 100,
				unit: "GRAM",
				calories: 300,
			}),
		];
		const recipe = recipeFactory.build({
			portions: 1,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredientVariantId: variants[1].id,
					ingredient: ingredientFactory.build({ ingredientVariants: variants }),
				}),
			],
		});

		// when
		const { nutrition } = getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(300);
	});

	test("marks only the nutrients that an ingredient is missing", () => {
		// given
		const recipe = recipeFactory.build({
			portions: 1,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 100, fat: 5 }),
				}),
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ fat: 1 }),
				}),
			],
		});

		// when
		const { nutrition, incompleteFields } =
			getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(100);
		expect(incompleteFields.has("calories")).toBe(true);
		expect(nutrition.fat).toBeCloseTo(6);
		expect(incompleteFields.has("fat")).toBe(false);
		expect(nutrition.sugar).toBeUndefined();
	});

	test.each([
		{ name: "a unit that cannot be converted", unit: "LITER" as const },
		{ name: "an unknown custom unit", customUnitId: "unknown-id" },
	])("excludes ingredients with $name", ({ unit, customUnitId }) => {
		// given
		const recipe = recipeFactory.build({
			portions: 1,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 100 }),
				}),
				recipeIngredientFactory.build({
					amount: 1,
					unit,
					customUnitId,
					ingredient: buildIngredient({ calories: 999 }),
				}),
			],
		});

		// when
		const { nutrition, incompleteFields } =
			getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(100);
		expect(incompleteFields.has("calories")).toBe(true);
	});

	test("adds nested sub-recipes by their portions", () => {
		// given
		const stock = subRecipeFactory.build({
			portions: 2,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 80, fat: 8 }),
				}),
			],
		});
		const sauce = subRecipeFactory.build({
			portions: 4,
			recipeIngredients: [
				{ amount: 1, subRecipe: stock },
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 360 }),
				}),
			],
		});
		const recipe = recipeFactory.build({
			portions: 2,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 200, fat: 1 }),
				}),
				{ amount: 1.5, subRecipe: sauce },
			],
		});

		// when
		const { nutrition, incompleteFields } =
			getRecipeNutritionPerPortion(recipe);

		// then
		// A portion of the sauce has (40 + 360) / 4 = 100 kcal and at least 4 / 4 = 1 g fat.
		expect(nutrition.calories).toBeCloseTo((200 + 1.5 * 100) / 2);
		expect(incompleteFields.has("calories")).toBe(false);
		expect(nutrition.fat).toBeCloseTo((1 + 1.5 * 1) / 2);
		expect(incompleteFields.has("fat")).toBe(true);
	});

	test("marks all nutrients for a sub-recipe without ingredients", () => {
		// given
		const recipe = recipeFactory.build({
			portions: 1,
			recipeIngredients: [
				recipeIngredientFactory.build({
					amount: 100,
					unit: "GRAM",
					ingredient: buildIngredient({ calories: 100 }),
				}),
				{ amount: 1, subRecipe: subRecipeFactory.build() },
			],
		});

		// when
		const { nutrition, incompleteFields } =
			getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition.calories).toBeCloseTo(100);
		expect(incompleteFields.has("calories")).toBe(true);
	});

	test("returns no values without ingredients", () => {
		// given
		const recipe = recipeFactory.build({ recipeIngredients: [] });

		// when
		const { nutrition } = getRecipeNutritionPerPortion(recipe);

		// then
		expect(nutrition).toEqual({});
	});
});
