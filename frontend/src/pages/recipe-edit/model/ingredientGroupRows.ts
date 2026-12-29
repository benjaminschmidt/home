import type { RecipeFormValues } from "@/pages/recipe-edit/model/recipeFormSchema.ts";

// A group row is a heading, so the rows up to the next group row belong to it.
type Rows = Pick<RecipeFormValues["recipeIngredients"][number], "type">[];

// The index after the last row of the section that contains the row.
const getSectionEnd = (rows: Rows, index: number) => {
	const nextGroupIndex = rows.findIndex(
		({ type }, otherIndex) => otherIndex > index && type === "group",
	);
	return nextGroupIndex === -1 ? rows.length : nextGroupIndex;
};

const getAdjacentGroupMoves = (rows: Rows, upperGroupIndex: number) => {
	const lowerGroupIndex = getSectionEnd(rows, upperGroupIndex);
	if (lowerGroupIndex === rows.length) return [];

	const lowerGroupSize = getSectionEnd(rows, lowerGroupIndex) - lowerGroupIndex;
	return Array.from({ length: lowerGroupSize }, (_, offset) => ({
		from: lowerGroupIndex + offset,
		to: upperGroupIndex + offset,
	}));
};

// The moves of single rows that swap a group, including its ingredients, with the neighboring group.
// Without a neighboring group, there are none, because ungrouped ingredients always come first.
const getGroupMoves = (
	rows: Rows,
	groupIndex: number,
	direction: "up" | "down",
) => {
	if (direction === "down") return getAdjacentGroupMoves(rows, groupIndex);

	const previousGroupIndex = rows
		.slice(0, groupIndex)
		.map(({ type }) => type)
		.lastIndexOf("group");
	return previousGroupIndex === -1
		? []
		: getAdjacentGroupMoves(rows, previousGroupIndex);
};

// Groups and ingredients are numbered separately, and ingredients continue across groups.
const getRowNumber = (rows: Rows, index: number) => {
	const isGroup = rows[index]?.type === "group";
	return rows
		.slice(0, index + 1)
		.filter(({ type }) => (type === "group") === isGroup).length;
};

export { getGroupMoves, getRowNumber, getSectionEnd };
