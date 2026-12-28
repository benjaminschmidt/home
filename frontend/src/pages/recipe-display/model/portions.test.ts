import { describe, expect, test } from "vitest";
import { portionsSchema } from "@/pages/recipe-display/model/portions.ts";

describe("portionsSchema", () => {
	test.each([
		{ draft: "4", expected: 4 },
		{ draft: " 12 ", expected: 12 },
		{ draft: "", expected: undefined },
		{ draft: "  ", expected: undefined },
	])("parses '$draft' as $expected", ({ draft, expected }) => {
		// when
		const result = portionsSchema.safeParse(draft);

		// then
		expect(result).toEqual({ success: true, data: expected });
	});

	test.each(["0", "-1", "1.5", "abc", "1e999"])("rejects '%s'", (draft) => {
		// when
		const result = portionsSchema.safeParse(draft);

		// then
		expect(result.error?.issues[0]?.message).toBe(
			"Portions must be a whole number greater than 0",
		);
	});
});
