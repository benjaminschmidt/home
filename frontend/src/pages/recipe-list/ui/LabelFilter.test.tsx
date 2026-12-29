import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { LabelFilter } from "@/pages/recipe-list/ui/LabelFilter.tsx";

afterEach(cleanup);

const renderFilter = (labels: string[], selectedLabel?: string) => {
	const onLabelChange = vi.fn();
	render(
		<LabelFilter
			labels={labels}
			selectedLabel={selectedLabel}
			onLabelChange={onLabelChange}
		/>,
	);
	return { onLabelChange };
};

const chips = () =>
	screen
		.queryAllByRole("button")
		.map((chip) => [chip.textContent, chip.getAttribute("aria-pressed")]);

describe("LabelFilter", () => {
	test("selects another label", () => {
		// given
		const { onLabelChange } = renderFilter(["Quick", "Vegan"], "quick");
		expect(chips()).toEqual([
			["Quick", "true"],
			["Vegan", "false"],
		]);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Vegan" }));

		// then
		expect(onLabelChange).toHaveBeenCalledExactlyOnceWith("Vegan");
	});

	test("clears the selected label", () => {
		// given
		const { onLabelChange } = renderFilter(["Quick", "Vegan"], "Quick");

		// when
		fireEvent.click(screen.getByRole("button", { name: "Quick" }));

		// then
		expect(onLabelChange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	test("shows a selected label that no longer exists", () => {
		// when
		renderFilter(["Vegan"], "Quick");

		// then
		expect(chips()).toEqual([
			["Quick", "true"],
			["Vegan", "false"],
		]);
	});

	test("renders nothing without labels", () => {
		// when
		renderFilter([]);

		// then
		expect(screen.queryByRole("group")).toBeNull();
	});
});
