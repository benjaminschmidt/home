import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ReorderableRow } from "@/shared/ui/list/ReorderableRow.tsx";

afterEach(cleanup);

const renderRow = (index: number, count: number, disabled = false) => {
	const onMove = vi.fn();
	const onRemove = vi.fn();
	render(
		<ReorderableRow
			label="Step"
			index={index}
			count={count}
			disabled={disabled}
			onMove={onMove}
			onRemove={onRemove}
		>
			content
		</ReorderableRow>,
	);
	return { onMove, onRemove };
};

const isDisabled = (name: string) =>
	screen.getByRole<HTMLButtonElement>("button", { name }).disabled;

describe("ReorderableRow", () => {
	test("moves and removes the row", () => {
		// given
		const { onMove, onRemove } = renderRow(1, 3);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Move step 2 up" }));
		fireEvent.click(screen.getByRole("button", { name: "Move step 2 down" }));
		fireEvent.click(screen.getByRole("button", { name: "Remove step 2" }));

		// then
		expect(onMove.mock.calls).toEqual([
			[1, 0],
			[1, 2],
		]);
		expect(onRemove).toHaveBeenCalledExactlyOnceWith(1);
	});

	test.each([
		{ index: 0, up: true, down: false },
		{ index: 1, up: false, down: false },
		{ index: 2, up: false, down: true },
	])("limits the movement of row $index of 3", ({ index, up, down }) => {
		// when
		renderRow(index, 3);

		// then
		expect(isDisabled(`Move step ${index + 1} up`)).toBe(up);
		expect(isDisabled(`Move step ${index + 1} down`)).toBe(down);
	});

	test("uses a different number and different limits than the position", () => {
		// given
		const onMove = vi.fn();
		render(
			<ReorderableRow
				label="Group"
				index={0}
				count={3}
				number={2}
				canMoveUp
				canMoveDown={false}
				onMove={onMove}
				onRemove={vi.fn()}
			>
				content
			</ReorderableRow>,
		);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Move group 2 up" }));

		// then
		expect(onMove).toHaveBeenCalledExactlyOnceWith(0, -1);
		expect(isDisabled("Move group 2 down")).toBe(true);
	});

	test("disables all actions", () => {
		// when
		renderRow(1, 3, true);

		// then
		expect(isDisabled("Move step 2 up")).toBe(true);
		expect(isDisabled("Move step 2 down")).toBe(true);
		expect(isDisabled("Remove step 2")).toBe(true);
	});
});
