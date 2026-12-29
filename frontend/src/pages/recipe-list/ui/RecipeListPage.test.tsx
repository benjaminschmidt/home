import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RecipeListPage } from "@/pages/recipe-list/ui/RecipeListPage.tsx";
import { recipeFactory } from "@/shared/testing";

vi.mock("@tanstack/react-router", () => ({
	useLocation: () => ({ pathname: "/recipes" }),
	createLink: (Comp: ReactNode) => Comp,
}));

describe("RecipeListPage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	test("renders the search field and recipes", () => {
		// given
		const recipes = [
			recipeFactory.build({ name: "Chicken Curry" }),
			recipeFactory.build({ name: "Pancakes" }),
		];

		// when
		render(
			<RecipeListPage
				recipes={recipes}
				search="chicken"
				onSearchChange={vi.fn()}
				labels={["Quick"]}
				onLabelChange={vi.fn()}
			/>,
		);

		// then
		expect((screen.getByLabelText("Search") as HTMLInputElement).value).toBe(
			"chicken",
		);
		expect(screen.getByText("Chicken Curry")).toBeDefined();
		expect(screen.getByText("Pancakes")).toBeDefined();
		expect(screen.getByRole("button", { name: "Quick" })).toBeDefined();
		expect(screen.getByLabelText("Add recipe")).toBeDefined();
	});

	test("forwards search changes", () => {
		// given
		vi.useFakeTimers();
		const onSearchChange = vi.fn();
		render(
			<RecipeListPage
				recipes={[]}
				search=""
				onSearchChange={onSearchChange}
				labels={[]}
				onLabelChange={vi.fn()}
			/>,
		);

		// when
		fireEvent.change(screen.getByLabelText("Search"), {
			target: { value: "rice" },
		});
		act(() => {
			vi.advanceTimersByTime(300);
		});

		// then
		expect(onSearchChange).toHaveBeenCalledWith("rice");
	});
});
