import { expect, test } from "vitest";
import { normalizeLabels } from "@/pages/recipe-edit/model/labels.ts";

test("normalizeLabels trims, removes duplicates and adopts the existing spelling", () => {
	expect(
		normalizeLabels(
			["Vegan", " quick ", "QUICK", " ", " New ", "new"],
			["Quick", "Vegan"],
		),
	).toEqual(["Vegan", "Quick", "New"]);
});
