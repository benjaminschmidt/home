import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, test } from "vitest";
import { CardGrid } from "@/shared/ui/list/CardGrid.tsx";

describe("CardGrid", () => {
	test("renders its children and attaches the sentinel after the list", () => {
		// given
		const sentinelRef = createRef<HTMLDivElement>();

		// when
		render(
			<CardGrid sentinelRef={sentinelRef}>
				<li>Item</li>
			</CardGrid>,
		);

		// then
		expect(screen.getByText("Item")).toBeDefined();
		expect(sentinelRef.current?.previousElementSibling).toBe(
			screen.getByRole("list"),
		);
	});
});
