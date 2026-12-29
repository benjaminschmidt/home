import { describe, expect, test } from "vitest";
import {
	formatPortions,
	portionsSchema,
} from "@/pages/recipe-display/model/portions.ts";

describe("portionsSchema", () => {
	test.each([
		{ draft: "4", expected: 4 },
		{ draft: " 12 ", expected: 12 },
		{ draft: "1.5", expected: 1.5 },
		{ draft: "", expected: undefined },
		{ draft: "  ", expected: undefined },
	])("parses '$draft' as $expected", ({ draft, expected }) => {
		// when
		const result = portionsSchema.safeParse(draft);

		// then
		expect(result).toEqual({ success: true, data: expected });
	});

	test.each(["0", "-1", "abc", "1e999"])("rejects '%s'", (draft) => {
		// when
		const result = portionsSchema.safeParse(draft);

		// then
		expect(result.error?.issues[0]?.message).toBe(
			"Portions must be a number greater than 0",
		);
	});
});

describe("formatPortions", () => {
	test.each([
		{ portions: 4, expected: "4" },
		{ portions: 2 / 3, expected: "0.67" },
		{ portions: 0.001, expected: "0.001" },
	])("formats $portions as $expected", ({ portions, expected }) => {
		expect(formatPortions(portions)).toBe(expected);
	});
});
