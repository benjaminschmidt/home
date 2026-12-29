import { describe, expect, test } from "vitest";
import {
	getGroupMoves,
	getRowNumber,
	getSectionEnd,
} from "@/pages/recipe-edit/model/ingredientGroupRows.ts";

const row = (name: string) => ({
	name,
	type: /^[A-Z]/.test(name) ? ("group" as const) : ("ingredient" as const),
});
const rows = ["salt", "Dough", "flour", "milk", "Icing", "sugar", "Empty"].map(
	row,
);

const moveGroup = (index: number, direction: "up" | "down") => {
	const result = [...rows];
	for (const { from, to } of getGroupMoves(rows, index, direction)) {
		result.splice(to, 0, ...result.splice(from, 1));
	}
	return result.map(({ name }) => name).join(" ");
};

describe("getSectionEnd", () => {
	test.each([
		[0, 1],
		[1, 4],
		[3, 4],
		[4, 6],
		[6, 7],
	])("ends the section of row %i at %i", (index, end) => {
		expect(getSectionEnd(rows, index)).toBe(end);
	});
});

describe("getGroupMoves", () => {
	test("swaps groups of different sizes together with their ingredients", () => {
		const swapped = "salt Icing sugar Dough flour milk Empty";

		expect(moveGroup(1, "down")).toBe(swapped);
		expect(moveGroup(4, "up")).toBe(swapped);
	});

	test("moves an empty group", () => {
		expect(moveGroup(6, "up")).toBe("salt Dough flour milk Empty Icing sugar");
	});

	test("does not move the first group up or the last group down", () => {
		expect(getGroupMoves(rows, 1, "up")).toEqual([]);
		expect(getGroupMoves(rows, 6, "down")).toEqual([]);
	});
});

describe("getRowNumber", () => {
	test("numbers groups and ingredients separately", () => {
		expect(rows.map((_, index) => getRowNumber(rows, index))).toEqual([
			1, 1, 2, 3, 2, 4, 3,
		]);
	});
});
