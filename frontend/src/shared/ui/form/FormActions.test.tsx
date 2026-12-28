import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { FormActions } from "@/shared/ui/form/FormActions.tsx";

afterEach(cleanup);

const renderActions = (
	overrides: Partial<ComponentProps<typeof FormActions>> = {},
) => {
	const props: ComponentProps<typeof FormActions> = {
		canSave: true,
		onCancel: vi.fn(),
		onDiscard: vi.fn(),
		onSave: vi.fn(),
		hasUnsavedChanges: true,
		...overrides,
	};

	render(<FormActions {...props} />);
	return props;
};

describe("FormActions", () => {
	test("renders the actions, unsaved label, and update error", () => {
		// when
		renderActions({ errorMessage: "Some changes could not be saved." });

		// then
		expect(screen.getByRole("region", { name: "Form actions" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Reset" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
		expect(screen.getByText("Unsaved changes")).toBeTruthy();
		expect(screen.getByText("Some changes could not be saved.")).toBeTruthy();
	});

	test("disables Save when there are no unsaved changes", () => {
		// when
		renderActions({ canSave: false, hasUnsavedChanges: false });

		// then
		expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("renders and calls Delete when provided", () => {
		// given
		const onDelete = vi.fn();

		// when
		renderActions({ onDelete });
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));

		// then
		expect(onDelete).toHaveBeenCalledOnce();
	});

	test("does not render Delete when no callback is provided", () => {
		// when
		renderActions();

		// then
		expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
	});

	test("calls the top-level actions", () => {
		// given
		const props = renderActions();

		// when
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));
		fireEvent.click(screen.getByRole("button", { name: "Save" }));
		fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

		// then
		expect(props.onDiscard).toHaveBeenCalledOnce();
		expect(props.onSave).toHaveBeenCalledOnce();
		expect(props.onCancel).toHaveBeenCalledOnce();
	});

	test("disables all actions while submitting", () => {
		// when
		renderActions({ isSubmitting: true, onDelete: vi.fn() });

		// then
		expect(screen.getByRole("button", { name: "Reset" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(screen.getByRole("button", { name: "Delete" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("provides a tooltip for Save", async () => {
		// given
		renderActions();

		// when
		fireEvent.mouseOver(screen.getByRole("button", { name: "Save" }));

		// then
		expect((await screen.findByRole("tooltip")).textContent).toBe("Save");
	});

	test("uses custom labels", () => {
		// when
		renderActions({ saveLabel: "Save all", unsavedLabel: "2 unsaved changes" });

		// then
		expect(screen.getByRole("button", { name: "Save all" })).toBeTruthy();
		expect(screen.getByText("2 unsaved changes")).toBeTruthy();
	});
});
