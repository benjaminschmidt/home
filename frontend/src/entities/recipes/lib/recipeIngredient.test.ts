import { describe, expect, test } from "vitest";
import { getRecipeIngredientDetail } from "@/entities/recipes/lib/recipeIngredient.ts";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeIngredientFactory,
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
