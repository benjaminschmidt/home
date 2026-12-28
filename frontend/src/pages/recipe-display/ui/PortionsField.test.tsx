import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { PortionsField } from "@/pages/recipe-display/ui/PortionsField.tsx";

afterEach(cleanup);

const errorMessage = "Portions must be a whole number greater than 0";

const renderAndChange = (value: string) => {
	const onPortionsChange = vi.fn();
	render(
		<PortionsField
			portions={4}
			defaultPortions={4}
			onPortionsChange={onPortionsChange}
		/>,
	);
	const input = screen.getByLabelText("Portions");
	fireEvent.change(input, { target: { value } });
	return { input, onPortionsChange };
};

describe("PortionsField", () => {
	test("applies valid portions immediately", () => {
		// when
		const { onPortionsChange } = renderAndChange("8");

		// then
		expect(onPortionsChange).toHaveBeenCalledExactlyOnceWith(8);
		expect(screen.queryByText(errorMessage)).toBeNull();
	});

	test("resets the portions when the input is blank", () => {
		// when
		const { input, onPortionsChange } = renderAndChange("");

		// then
		expect(onPortionsChange).toHaveBeenCalledExactlyOnceWith(undefined);
		expect(input).toHaveProperty("value", "");
	});

	test("shows an error for invalid portions without applying them", () => {
		// when
		const { onPortionsChange } = renderAndChange("0");

		// then
		expect(screen.getByText(errorMessage)).toBeTruthy();
		expect(onPortionsChange).not.toHaveBeenCalled();
	});

	test("resets changed portions to the default", () => {
		// given
		const onPortionsChange = vi.fn();
		render(
			<PortionsField
				portions={8}
				defaultPortions={4}
				onPortionsChange={onPortionsChange}
			/>,
		);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));

		// then
		expect(screen.getByLabelText("Portions")).toHaveProperty("value", "4");
		expect(onPortionsChange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	test("disables the reset for default portions", () => {
		// when
		render(<PortionsField portions={4} defaultPortions={4} />);

		// then
		expect(screen.getByRole("button", { name: "Reset" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("shows the portions in effect again on blur", () => {
		// given
		const { input } = renderAndChange("abc");

		// when
		fireEvent.blur(input);

		// then
		expect(input).toHaveProperty("value", "4");
		expect(screen.queryByText(errorMessage)).toBeNull();
	});
});
