import { describe, expect, test } from "vitest";
import { optionalUrlSchema } from "@/shared/lib/optionalUrlSchema.ts";

describe("optionalUrlSchema", () => {
	test("trims a link", () => {
		expect(optionalUrlSchema.parse(" https://shop.example/bread ")).toBe(
			"https://shop.example/bread",
		);
	});

	test.each(["", "  "])("maps a blank link to undefined (%j)", (url) => {
		expect(optionalUrlSchema.parse(url)).toBeUndefined();
	});

	test.each([
		"shop.example",
		"https://",
		"https://shop.example/a b",
		"javascript:alert(1)",
		`https://shop.example/${"a".repeat(2048)}`,
	])("rejects an invalid link (%s)", (url) => {
		expect(optionalUrlSchema.safeParse(url).success).toBe(false);
	});
});
