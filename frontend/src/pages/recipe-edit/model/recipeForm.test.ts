import { describe, expect, test } from "vitest";
import {
	createEmptyIngredientGroup,
	createEmptyRecipeIngredient,
	createEmptySubRecipe,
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
	subRecipeFactory,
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
			sourceUrl: "https://recipes.example/soup",
			favorite: true,
			labels: ["Quick", "Vegan"],
			recipeIngredients: [first, second],
			recipeInstructions: [{ instruction: " Chop " }, { instruction: "Boil" }],
		});

		// when
		const request = toRecipeWriteRequest(createRecipeFormDefaultValues(recipe));

		// then
		expect(request).toStrictEqual({
			name: "Soup",
			portions: 4,
			sourceUrl: "https://recipes.example/soup",
			favorite: true,
			labels: ["Quick", "Vegan"],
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

describe("toRecipeWriteRequest with sub-recipes", () => {
	test("sends the id and the portions between ingredients", () => {
		// given
		const ingredient = recipeIngredientFactory.build({
			amount: 1,
			unit: "GRAM",
		});
		const subRecipe = subRecipeFactory.build();
		const recipe = recipeFactory.build({
			recipeIngredients: [ingredient, { amount: 2.5, subRecipe }, ingredient],
		});

		// when
		const request = toRecipeWriteRequest(createRecipeFormDefaultValues(recipe));

		// then
		const ingredientRequest = {
			amount: 1,
			unit: "GRAM",
			ingredientVariantId: ingredient.ingredientVariantId,
		};
		expect(request.recipeIngredients).toStrictEqual([
			ingredientRequest,
			{ amount: 2.5, subRecipeId: subRecipe.id },
			ingredientRequest,
		]);
	});
});

describe("toRecipeWriteRequest with groups", () => {
	test("keeps the groups and the ingredients without a group", () => {
		// given
		const subRecipe = subRecipeFactory.build();
		const line = recipeIngredientFactory.build({ amount: 1, unit: "GRAM" });
		const recipe = recipeFactory.build({
			recipeIngredients: [
				line,
				{ ...line, groupName: "Dough" },
				{ amount: 2, subRecipe, groupName: "Dough" },
				{ ...line, groupName: "Icing" },
			],
		});

		// when
		const values = createRecipeFormDefaultValues(recipe);
		const request = toRecipeWriteRequest(values);

		// then
		expect(values.recipeIngredients.map(({ type }) => type)).toEqual([
			"ingredient",
			"group",
			"ingredient",
			"subRecipe",
			"group",
			"ingredient",
		]);
		const lineRequest = {
			amount: 1,
			unit: "GRAM",
			ingredientVariantId: line.ingredientVariantId,
		};
		expect(request.recipeIngredients).toStrictEqual([
			lineRequest,
			{ ...lineRequest, groupName: "Dough" },
			{ amount: 2, subRecipeId: subRecipe.id, groupName: "Dough" },
			{ ...lineRequest, groupName: "Icing" },
		]);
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

	test("rejects groups with a used name or without a name or ingredients", () => {
		// given
		const { recipeIngredients } = createRecipeFormDefaultValues(
			recipeFactory.build({
				recipeIngredients: [recipeIngredientFactory.build({ unit: "GRAM" })],
			}),
		);
		const group = (name: string) => ({
			...createEmptyIngredientGroup(name),
			name,
		});
		const getIssues = (rows: typeof recipeIngredients) =>
			recipeFormSchema
				.safeParse({ ...validValues, recipeIngredients: rows })
				.error?.issues.map(({ path, message }) => [path.join("."), message]);

		// then
		expect(
			getIssues([
				group("Dough"),
				...recipeIngredients,
				group(" Dough "),
				...recipeIngredients,
			]),
		).toEqual([["recipeIngredients.2.name", "Group name is already used"]]);
		expect(
			getIssues([group("Dough"), group("Icing"), ...recipeIngredients]),
		).toEqual([
			["recipeIngredients.0.name", "No ingredients in this group yet."],
		]);
		expect(getIssues([group(" "), ...recipeIngredients])).toEqual([
			["recipeIngredients.0.name", "Group name is required"],
		]);
	});

	test("rejects empty rows", () => {
		// when
		const result = recipeFormSchema.safeParse({
			...validValues,
			recipeIngredients: [
				createEmptyRecipeIngredient("new-0"),
				createEmptySubRecipe("new-1"),
			],
			recipeInstructions: [{ key: "new-0", instruction: " " }],
		});

		// then
		expect(result.error?.issues.map(({ path }) => path.join("."))).toEqual([
			"recipeIngredients.0.ingredient",
			"recipeIngredients.0.variantId",
			"recipeIngredients.0.amount",
			"recipeIngredients.0.unit",
			"recipeIngredients.1.subRecipe",
			"recipeIngredients.1.amount",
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
