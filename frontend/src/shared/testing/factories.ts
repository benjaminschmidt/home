import { faker } from "@faker-js/faker";
import { Factory } from "fishery";
import type {
	CustomUnitDto,
	GenericUnitDto,
	IngredientDto,
	IngredientVariantDto,
	RecipeDto,
	RecipeIngredientDto,
	SubRecipeDto,
} from "home-api";

const GENERIC_UNITS: GenericUnitDto[] = [
	"GRAM",
	"MILLIGRAM",
	"KILOGRAM",
	"OUNCE",
	"POUND",
	"MILLILITER",
	"LITER",
	"FLUID_OUNCE",
	"TEASPOON",
	"TABLESPOON",
	"CUP",
];

export const customUnitFactory = Factory.define<CustomUnitDto>(() => ({
	id: faker.string.uuid(),
	name: faker.lorem.word(),
	customUnitToConversionUnitFactor: faker.number.float({ min: 0.1, max: 100 }),
	conversionUnit: faker.helpers.arrayElement(GENERIC_UNITS),
}));

export const ingredientVariantFactory = Factory.define<IngredientVariantDto>(
	() => ({
		id: faker.string.uuid(),
		description: faker.lorem.word(),
		defaultVariant: false,
		unit: faker.helpers.arrayElement(GENERIC_UNITS),
		servingSize: faker.number.int({ min: 1, max: 500 }),
	}),
);

export const ingredientFactory = Factory.define<IngredientDto>(() => ({
	id: faker.string.uuid(),
	name: faker.food.ingredient(),
	ingredientVariants: ingredientVariantFactory.buildList(1, {
		defaultVariant: true,
	}),
	customUnits: [],
}));

export const recipeIngredientFactory = Factory.define<
	RecipeIngredientDto &
		Required<Pick<RecipeIngredientDto, "ingredient" | "ingredientVariantId">>
>(({ params }) => {
	const ingredient = ingredientFactory.build(params.ingredient);

	return {
		amount: faker.number.int({ min: 1, max: 500 }),
		ingredientVariantId: ingredient.ingredientVariants[0]?.id,
		ingredient,
	};
});

export const subRecipeFactory = Factory.define<SubRecipeDto>(() => ({
	id: faker.string.uuid(),
	name: faker.food.dish(),
	portions: faker.number.int({ min: 1, max: 8 }),
	recipeIngredients: [],
}));

export const recipeFactory = Factory.define<RecipeDto>(() => ({
	id: faker.string.uuid(),
	name: faker.food.dish(),
	portions: faker.number.int({ min: 1, max: 8 }),
	favorite: false,
	labels: [],
	recipeIngredients: [],
	recipeInstructions: [],
}));
