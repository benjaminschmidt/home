import { describe, expect, test } from "vitest";
import { getSiteName } from "@/pages/recipe-display/model/siteName.ts";

describe("getSiteName", () => {
	test.each([
		["https://www.recipes.example/pancakes?id=1", "recipes.example"],
		["http://blog.recipes.example:8080", "blog.recipes.example"],
		["https://[", "https://["],
	])("gets the name of %s", (url, siteName) => {
		expect(getSiteName(url)).toBe(siteName);
	});
});
