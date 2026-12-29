import { QueryClient } from "@tanstack/react-query";
import { listLabels } from "home-api";
import { expect, test, vi } from "vitest";
import { createLabelsQueryOptions } from "@/entities/recipes/api/labelsQueryOptions.ts";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return { ...actual, listLabels: vi.fn() };
});

test("createLabelsQueryOptions loads the names of all labels", async () => {
	// given
	vi.mocked(listLabels).mockResolvedValue({
		data: ["Quick", "Vegan"],
		error: undefined,
		request: new Request("http://localhost"),
		response: new Response(),
	});

	// when
	const result = await new QueryClient().fetchQuery(createLabelsQueryOptions());

	// then
	expect(result).toEqual(["Quick", "Vegan"]);
});
