import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { SearchableListPage } from "@/shared/ui/list/SearchableListPage.tsx";

vi.mock("@tanstack/react-router", () => ({
	createLink: (Comp: ReactNode) => Comp,
}));

describe("SearchableListPage", () => {
	test("renders the search, the add link and its children", () => {
		// when
		render(
			<SearchableListPage
				search="rice"
				onSearchChange={vi.fn()}
				addTo="/recipes/add"
				addLabel="Add recipe"
			>
				<p>Content</p>
			</SearchableListPage>,
		);

		// then
		expect((screen.getByLabelText("Search") as HTMLInputElement).value).toBe(
			"rice",
		);
		expect(screen.getByLabelText("Add recipe").getAttribute("to")).toBe(
			"/recipes/add",
		);
		expect(screen.getByText("Content")).toBeDefined();
	});
});
