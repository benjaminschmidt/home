import type { NutrientField } from "@/entities/ingredients/lib/customIngredient.ts";
import { formatUnit } from "@/entities/ingredients/lib/formatUnit.ts";

type IngredientNutrition = {
	servingSize?: number;
	unit?: string;
	calories?: number;
	carbohydrate?: number;
	fat?: number;
	protein?: number;
	saturatedFat?: number;
	sodium?: number;
	sugar?: number;
};

const formatNumber = (value: number) =>
	`${Math.round((value + Number.EPSILON) * 100) / 100}`;

const getIngredientDetail = (label: string, value?: number, unit?: string) => {
	if (value == null)
		return {
			label,
			value: "\u2014",
		};

	if (unit == null)
		return {
			label,
			value: formatNumber(value),
		};

	return {
		label,
		value: `${formatNumber(value)} ${unit}`,
	};
};

const getIngredientServingDetail = (ingredient?: IngredientNutrition) => {
	return getIngredientDetail(
		"Serving",
		ingredient?.servingSize,
		formatUnit(ingredient?.unit),
	);
};

const getIngredientNutritionDetailArray = (
	ingredient?: IngredientNutrition,
	incompleteFields?: ReadonlySet<NutrientField>,
) => {
	const getNutrientDetail = (
		label: string,
		field: NutrientField,
		unit: string,
	) => {
		const detail = getIngredientDetail(label, ingredient?.[field], unit);
		const isLowerBound =
			ingredient?.[field] != null && incompleteFields?.has(field);

		return isLowerBound ? { label, value: `≥ ${detail.value}` } : detail;
	};

	return [
		getNutrientDetail("Calories", "calories", "kcal"),
		getNutrientDetail("Protein", "protein", "g"),
		getNutrientDetail("Carbs", "carbohydrate", "g"),
		getNutrientDetail("Fat", "fat", "g"),
		getNutrientDetail("Saturated fat", "saturatedFat", "g"),
		getNutrientDetail("Sodium", "sodium", "g"),
		getNutrientDetail("Sugar", "sugar", "g"),
	];
};

export { getIngredientNutritionDetailArray, getIngredientServingDetail };
