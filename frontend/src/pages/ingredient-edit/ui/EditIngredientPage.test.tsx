import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import type { IngredientDto } from "home-api";
import {
	addCustomUnit,
	addIngredientVariant,
	createIngredient,
	deleteCustomUnit,
	deleteIngredient,
	deleteIngredientVariant,
	getIngredient,
	updateCustomUnit,
	updateIngredient,
	updateIngredientVariant,
} from "home-api";
import { afterEach, describe, expect, test, vi } from "vitest";
import { EditIngredientPage } from "@/pages/ingredient-edit/ui/EditIngredientPage.tsx";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
} from "@/shared/testing";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return {
		...actual,
		addCustomUnit: vi.fn(),
		addIngredientVariant: vi.fn(),
		createIngredient: vi.fn(),
		deleteCustomUnit: vi.fn(),
		deleteIngredient: vi.fn(),
		deleteIngredientVariant: vi.fn(),
		getIngredient: vi.fn(),
		updateCustomUnit: vi.fn(),
		updateIngredient: vi.fn(),
		updateIngredientVariant: vi.fn(),
	};
});

afterEach(cleanup);

const renderPage = (
	ingredientDto: IngredientDto,
	onCancel = vi.fn(),
	onDeleted = vi.fn(),
) => {
	const queryClient = new QueryClient();
	const page = (ingredient: IngredientDto) => (
		<QueryClientProvider client={queryClient}>
			<EditIngredientPage
				mode="edit"
				ingredientDto={ingredient}
				onCancel={onCancel}
				onDeleted={onDeleted}
			/>
		</QueryClientProvider>
	);
	const view = render(page(ingredientDto));
	return {
		rerenderIngredient: (ingredient: IngredientDto) =>
			view.rerender(page(ingredient)),
	};
};

const renderCreatePage = (onCancel = vi.fn(), onCreated = vi.fn()) => {
	const queryClient = new QueryClient();
	render(
		<QueryClientProvider client={queryClient}>
			<EditIngredientPage
				mode="create"
				onCancel={onCancel}
				onCreated={onCreated}
			/>
		</QueryClientProvider>,
	);
};

describe("EditIngredientPage", () => {
	test("prefills the form from the ingredient", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			conversionWeightAmount: 4,
			conversionVolumeAmount: 10,
			conversionWeightUnit: "GRAM",
			conversionVolumeUnit: "MILLILITER",
			ingredientVariants: [],
		});

		// when
		renderPage(ingredientDto);

		// then
		expect(screen.getByLabelText("Name")).toHaveProperty("value", "Flour");
		expect(screen.getByLabelText("Weight amount")).toHaveProperty("value", "4");
		expect(screen.getByLabelText("Volume amount")).toHaveProperty(
			"value",
			"10",
		);
		expect(screen.getByText("Ingredient")).toBeTruthy();
	});

	test("resets the editor when switching to another ingredient", () => {
		// given
		const firstIngredient = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [
				ingredientVariantFactory.build({ description: "Whole" }),
			],
		});
		const secondIngredient = ingredientFactory.build({
			name: "Butter",
			ingredientVariants: [
				ingredientVariantFactory.build({ description: "Salted" }),
			],
		});
		const queryClient = new QueryClient();
		const renderIngredient = (ingredientDto: IngredientDto) => (
			<QueryClientProvider client={queryClient}>
				<EditIngredientPage
					mode="edit"
					ingredientDto={ingredientDto}
					onCancel={vi.fn()}
					onDeleted={vi.fn()}
				/>
			</QueryClientProvider>
		);

		// when
		const { rerender } = render(renderIngredient(firstIngredient));
		rerender(renderIngredient(secondIngredient));

		// then
		expect(screen.getByLabelText("Name")).toHaveProperty("value", "Butter");
		expect(screen.getByLabelText("Description")).toHaveProperty(
			"value",
			"Salted",
		);
	});

	test("preselects the current default variant", () => {
		// given
		const variants = [
			ingredientVariantFactory.build({
				id: "a",
				description: "Whole",
				defaultVariant: false,
			}),
			ingredientVariantFactory.build({
				id: "b",
				description: "Sliced",
				defaultVariant: true,
			}),
		];
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: variants,
		});

		// when
		renderPage(ingredientDto);

		// then
		expect(
			screen.getByRole("combobox", { name: "Default variant" }).textContent,
		).toBe("Sliced");
	});

	test("sorts persisted variants alphabetically", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [
				ingredientVariantFactory.build({ description: "Unsalted" }),
				ingredientVariantFactory.build({ description: "Test" }),
				ingredientVariantFactory.build({ description: "Salted" }),
			],
		});

		// when
		renderPage(ingredientDto);

		// then
		expect(
			screen
				.getAllByRole("form", { name: /Ingredient variant:/ })
				.map((form) => form.getAttribute("aria-label")),
		).toEqual([
			"Ingredient variant: Salted",
			"Ingredient variant: Test",
			"Ingredient variant: Unsalted",
		]);
	});

	test("shows Add variant when an ingredient has no variants", () => {
		// given
		const ingredientDto = ingredientFactory.build({ ingredientVariants: [] });

		// when
		renderPage(ingredientDto);

		// then
		expect(screen.getByText("Variants")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Add variant" })).toBeTruthy();
	});

	test("renders sorted custom units and the add action", () => {
		const customUnits = [
			customUnitFactory.build({ id: "slice-id", name: "Slice" }),
			customUnitFactory.build({ id: "piece-id", name: "Piece" }),
		];
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [],
			customUnits,
		});

		renderPage(ingredientDto);

		expect(screen.getByText("Custom units")).toBeTruthy();
		expect(
			screen.getByRole("button", { name: "Add custom unit" }),
		).toBeTruthy();
		expect(
			screen
				.getAllByRole("form", { name: /Ingredient custom unit:/ })
				.map((form) => form.getAttribute("aria-label")),
		).toEqual([
			"Ingredient custom unit: Piece",
			"Ingredient custom unit: Slice",
		]);
	});

	test("creates a name-only custom unit from a draft", async () => {
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [],
		});
		const createdUnit = customUnitFactory.build({
			id: "slice-id",
			name: "Slice",
			customUnitToConversionUnitFactor: undefined,
			conversionUnit: undefined,
		});
		vi.mocked(addCustomUnit).mockResolvedValue({
			data: createdUnit,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});

		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add custom unit" }));
		const draftForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Custom unit",
		});

		fireEvent.change(within(draftForm).getByLabelText("Name"), {
			target: { value: "Slice" },
		});
		fireEvent.click(within(draftForm).getByRole("button", { name: "Save" }));

		await waitFor(() => {
			expect(vi.mocked(addCustomUnit)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id },
				body: {
					name: "Slice",
					customUnitToConversionUnitFactor: undefined,
					conversionUnit: undefined,
				},
			});
		});
	});

	test("updates an existing custom unit", async () => {
		const customUnit = customUnitFactory.build({
			id: "slice-id",
			name: "Slice",
			customUnitToConversionUnitFactor: 30,
			conversionUnit: "GRAM",
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [customUnit],
		});
		const updatedUnit = {
			...customUnit,
			name: "Chunk",
			customUnitToConversionUnitFactor: 40,
		};
		vi.mocked(updateCustomUnit).mockResolvedValue({
			data: updatedUnit,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});

		renderPage(ingredientDto);
		const unitForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.change(within(unitForm).getByLabelText("Name"), {
			target: { value: "Chunk" },
		});
		fireEvent.change(
			within(unitForm).getByLabelText("Amount for 1 custom unit"),
			{ target: { value: "40" } },
		);
		fireEvent.click(within(unitForm).getByRole("button", { name: "Save" }));

		await waitFor(() => {
			expect(vi.mocked(updateCustomUnit)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id, unitId: customUnit.id },
				body: {
					name: "Chunk",
					customUnitToConversionUnitFactor: 40,
					conversionUnit: "GRAM",
				},
			});
		});
	});

	test("uses refetched conversion data when saving a pristine custom unit", async () => {
		const unit = customUnitFactory.build({
			name: "Slice",
			customUnitToConversionUnitFactor: 30,
			conversionUnit: "GRAM",
		});
		const ingredient = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [unit],
		});
		const { rerenderIngredient } = renderPage(ingredient);
		const refreshedUnit = { ...unit, customUnitToConversionUnitFactor: 50 };
		rerenderIngredient({ ...ingredient, customUnits: [refreshedUnit] });
		expect(screen.getByLabelText("Amount for 1 custom unit")).toHaveProperty(
			"value",
			"50",
		);
		expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
			"disabled",
			true,
		);

		vi.mocked(updateCustomUnit).mockResolvedValue({
			data: { ...refreshedUnit, name: "Chunk" },
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		const unitForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.change(within(unitForm).getByLabelText("Name"), {
			target: { value: "Chunk" },
		});
		fireEvent.click(within(unitForm).getByRole("button", { name: "Save" }));
		await waitFor(() => {
			expect(updateCustomUnit).toHaveBeenCalledWith({
				path: { ingredientId: ingredient.id, unitId: unit.id },
				body: {
					name: "Chunk",
					customUnitToConversionUnitFactor: 50,
					conversionUnit: "GRAM",
				},
			});
			expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
				"disabled",
				true,
			);
		});
	});

	test("preserves unsaved custom unit edits on refetch and discards to the latest data", () => {
		const unit = customUnitFactory.build({
			name: "Slice",
			customUnitToConversionUnitFactor: 30,
			conversionUnit: "GRAM",
		});
		const ingredient = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [unit],
		});
		const { rerenderIngredient } = renderPage(ingredient);
		const unitForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.change(within(unitForm).getByLabelText("Name"), {
			target: { value: "Chunk" },
		});
		rerenderIngredient({
			...ingredient,
			customUnits: [{ ...unit, customUnitToConversionUnitFactor: 50 }],
		});
		expect(within(unitForm).getByLabelText("Name")).toHaveProperty(
			"value",
			"Chunk",
		);
		expect(
			within(unitForm).getByLabelText("Amount for 1 custom unit"),
		).toHaveProperty("value", "30");
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));
		expect(within(unitForm).getByLabelText("Name")).toHaveProperty(
			"value",
			"Slice",
		);
		expect(
			within(unitForm).getByLabelText("Amount for 1 custom unit"),
		).toHaveProperty("value", "50");
		expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("blocks individual saves and form submission until a persisted name is released", async () => {
		vi.mocked(updateCustomUnit).mockClear();
		const piece = customUnitFactory.build({ name: "Piece" });
		const slice = customUnitFactory.build({ name: "Slice" });
		const ingredient = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [piece, slice],
		});
		const { rerenderIngredient } = renderPage(ingredient);
		const pieceForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Piece",
		});
		const sliceForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.change(within(pieceForm).getByLabelText("Name"), {
			target: { value: "Chunk" },
		});
		fireEvent.change(within(sliceForm).getByLabelText("Name"), {
			target: { value: "Piece" },
		});
		expect(
			within(sliceForm).getByRole("button", { name: "Save" }),
		).toHaveProperty("disabled", true);
		expect(
			within(pieceForm).getByRole("button", { name: "Save" }),
		).toHaveProperty("disabled", false);
		expect(
			within(sliceForm).getByText(/is still saved for another unit/),
		).toBeTruthy();
		fireEvent.submit(sliceForm);
		expect(updateCustomUnit).not.toHaveBeenCalled();

		vi.mocked(updateCustomUnit).mockResolvedValue({
			data: { ...piece, name: "Chunk" },
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		fireEvent.click(within(pieceForm).getByRole("button", { name: "Save" }));
		await waitFor(() =>
			expect(updateCustomUnit).toHaveBeenCalledWith({
				path: { ingredientId: ingredient.id, unitId: piece.id },
				body: expect.objectContaining({ name: "Chunk" }),
			}),
		);
		rerenderIngredient({
			...ingredient,
			customUnits: [{ ...piece, name: "Chunk" }, slice],
		});
		await waitFor(() =>
			expect(
				within(sliceForm).getByRole("button", { name: "Save" }),
			).toHaveProperty("disabled", false),
		);
		expect(
			within(sliceForm).queryByText(/is still saved for another unit/),
		).toBeNull();
	});

	test("blocks creating a draft using another unit's unsaved old name", () => {
		vi.mocked(addCustomUnit).mockClear();
		const ingredient = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [customUnitFactory.build({ name: "Slice" })],
		});
		renderPage(ingredient);
		const existing = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.change(within(existing).getByLabelText("Name"), {
			target: { value: "Chunk" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Add custom unit" }));
		const draft = screen.getByRole("form", {
			name: "Ingredient custom unit: Custom unit",
		});
		fireEvent.change(within(draft).getByLabelText("Name"), {
			target: { value: "Slice" },
		});
		expect(within(draft).getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			true,
		);
		fireEvent.submit(draft);
		expect(addCustomUnit).not.toHaveBeenCalled();
	});

	test("deletes a persisted custom unit after confirmation", async () => {
		const customUnit = customUnitFactory.build({
			id: "slice-id",
			name: "Slice",
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [],
			customUnits: [customUnit],
		});
		vi.mocked(deleteCustomUnit).mockResolvedValue({
			data: undefined,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});

		renderPage(ingredientDto);
		const unitForm = screen.getByRole("form", {
			name: "Ingredient custom unit: Slice",
		});
		fireEvent.click(within(unitForm).getByRole("button", { name: "Delete" }));

		expect(
			screen.getByText(/Permanently delete custom unit "Slice"/),
		).toBeTruthy();
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Delete",
			}),
		);

		await waitFor(() => {
			expect(vi.mocked(deleteCustomUnit)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id, unitId: customUnit.id },
			});
		});
	});

	test("shows multiple empty variant drafts at the top", () => {
		// given
		const existingVariant = ingredientVariantFactory.build({
			description: "Whole",
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [existingVariant],
		});
		renderPage(ingredientDto);

		// when
		const addButton = screen.getByRole("button", { name: "Add variant" });
		fireEvent.click(addButton);
		fireEvent.click(addButton);

		// then
		expect(
			screen
				.getAllByRole("form", { name: /Ingredient variant:/ })
				.map((form) => form.getAttribute("aria-label")),
		).toEqual([
			"Ingredient variant: Variant",
			"Ingredient variant: Variant",
			"Ingredient variant: Whole",
		]);
		expect(screen.getAllByLabelText("Description")).toHaveLength(3);
		expect(screen.getByText("2 unsaved changes")).toBeTruthy();
	});

	test("creates a draft variant from its card Save action", async () => {
		// given
		const ingredientDto = ingredientFactory.build({ ingredientVariants: [] });
		const createdVariant = ingredientVariantFactory.build({
			description: "Whole",
		});
		vi.mocked(addIngredientVariant).mockResolvedValue({
			data: createdVariant,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
		const draftForm = screen.getByRole("form", {
			name: "Ingredient variant: Variant",
		});

		// when
		fireEvent.change(within(draftForm).getByLabelText("Description"), {
			target: { value: "Whole" },
		});
		fireEvent.change(within(draftForm).getByLabelText("Shop link"), {
			target: { value: "https://shop.example/bread" },
		});
		fireEvent.click(within(draftForm).getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(addIngredientVariant)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id },
				body: expect.objectContaining({
					description: "Whole",
					shopUrl: "https://shop.example/bread",
				}),
			});
			expect(
				screen.queryByRole("form", {
					name: "Ingredient variant: Variant",
				}),
			).toBeNull();
		});
		expect(screen.getByLabelText("Name")).toHaveProperty("disabled", false);
		expect(screen.getByRole("button", { name: "Add variant" })).toHaveProperty(
			"disabled",
			false,
		);
	});

	test("removes an unsaved draft locally", () => {
		// given
		const ingredientDto = ingredientFactory.build({ ingredientVariants: [] });
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
		const draftForm = screen.getByRole("form", {
			name: "Ingredient variant: Variant",
		});

		// when
		fireEvent.click(within(draftForm).getByRole("button", { name: "Delete" }));

		// then
		expect(
			screen.queryByRole("form", { name: "Ingredient variant: Variant" }),
		).toBeNull();
		expect(vi.mocked(addIngredientVariant)).not.toHaveBeenCalled();
	});

	test("creates valid drafts before saving the ingredient in Save all", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: [],
		});
		const createdVariant = ingredientVariantFactory.build({
			description: "Whole",
		});
		vi.mocked(addIngredientVariant).mockResolvedValue({
			data: createdVariant,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		vi.mocked(updateIngredient).mockResolvedValue({
			data: { ...ingredientDto, name: "Sourdough" },
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
		fireEvent.change(screen.getByLabelText("Description"), {
			target: { value: "Whole" },
		});
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Sourdough" },
		});

		// when
		fireEvent.click(screen.getByRole("button", { name: "Save all" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(addIngredientVariant)).toHaveBeenCalledOnce();
			expect(vi.mocked(updateIngredient)).toHaveBeenCalledOnce();
		});
		expect(
			Math.max(...vi.mocked(addIngredientVariant).mock.invocationCallOrder),
		).toBeLessThan(vi.mocked(updateIngredient).mock.invocationCallOrder[0]);
	});

	test("sets a draft variant as the default in a single Save all", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Butter",
			ingredientVariants: [],
		});
		const createdVariant = ingredientVariantFactory.build({
			description: "Unsalted",
			defaultVariant: false,
		});
		vi.mocked(addIngredientVariant).mockResolvedValue({
			data: createdVariant,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		vi.mocked(updateIngredient).mockResolvedValue({
			data: {
				...ingredientDto,
				ingredientVariants: [{ ...createdVariant, defaultVariant: true }],
			},
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
		fireEvent.change(screen.getByLabelText("Description"), {
			target: { value: "Unsalted" },
		});

		// when
		fireEvent.mouseDown(
			screen.getByRole("combobox", { name: "Default variant" }),
		);
		fireEvent.click(screen.getByRole("option", { name: "Unsalted" }));

		// then
		expect(
			within(screen.getByRole("form", { name: "Ingredient" })).getByRole(
				"button",
				{ name: "Save" },
			),
		).toHaveProperty("disabled", true);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Save all" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(updateIngredient)).toHaveBeenCalledWith(
				expect.objectContaining({
					body: expect.objectContaining({
						defaultVariantId: createdVariant.id,
					}),
				}),
			);
		});
	});

	test("restores the previous default when the selected draft is removed", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [
				ingredientVariantFactory.build({
					description: "Salted",
					defaultVariant: true,
				}),
			],
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
		const selector = screen.getByRole("combobox", { name: "Default variant" });
		fireEvent.mouseDown(selector);
		fireEvent.click(screen.getByRole("option", { name: "New variant" }));
		expect(selector.textContent).toBe("New variant");

		// when
		fireEvent.click(
			within(
				screen.getByRole("form", { name: "Ingredient variant: Variant" }),
			).getByRole("button", { name: "Delete" }),
		);

		// then
		expect(selector.textContent).toBe("Salted");
		expect(screen.queryByText(/unsaved change/)).toBeNull();
	});

	test("resets unsaved drafts without calling the API", () => {
		// given
		const ingredientDto = ingredientFactory.build({ ingredientVariants: [] });
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Add variant" }));

		// when
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));

		// then
		expect(
			screen.queryByRole("form", { name: "Ingredient variant: Variant" }),
		).toBeNull();
		expect(vi.mocked(addIngredientVariant)).not.toHaveBeenCalled();
	});

	test("renders an editor card for each ingredient variant", () => {
		// given
		const variants = [
			ingredientVariantFactory.build({
				id: "whole-id",
				description: "Whole",
				unit: "GRAM",
				servingSize: 100,
				calories: 165,
			}),
			ingredientVariantFactory.build({
				id: "sliced-id",
				description: "Sliced",
				unit: "GRAM",
				servingSize: 80,
				calories: 120,
			}),
		];
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: variants,
		});

		// when
		renderPage(ingredientDto);

		// then
		expect(screen.getByText("Variants")).toBeTruthy();
		expect(
			screen.getByRole("form", { name: "Ingredient variant: Whole" }),
		).toBeTruthy();
		expect(
			screen.getByRole("form", { name: "Ingredient variant: Sliced" }),
		).toBeTruthy();
		expect(screen.getAllByLabelText("Description")).toHaveLength(2);
		expect(screen.getAllByLabelText("Serving size")).toHaveLength(2);
	});

	test("renders a delete action next to Save for every ingredient variant", () => {
		// given
		const variants = ingredientVariantFactory.buildList(2, {
			unit: "GRAM",
			servingSize: 100,
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: variants,
		});

		// when
		renderPage(ingredientDto);

		// then
		for (const variant of variants) {
			const variantForm = screen.getByRole("form", {
				name: `Ingredient variant: ${variant.description}`,
			});
			expect(
				within(variantForm).getByRole("button", { name: "Save" }),
			).toBeTruthy();
			expect(
				within(variantForm).getByRole("button", { name: "Delete" }),
			).toBeTruthy();
		}
	});

	test("saves an individual variant and resets its baseline", async () => {
		// given
		const variant = ingredientVariantFactory.build({
			id: "whole-id",
			description: "Whole",
			unit: "GRAM",
			servingSize: 100,
			calories: 165,
		});
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: [variant],
		});
		const updatedVariant = { ...variant, description: "Sliced" };
		vi.mocked(updateIngredientVariant).mockResolvedValue({
			data: updatedVariant,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		const variantForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});

		// when
		fireEvent.change(within(variantForm).getByLabelText("Description"), {
			target: { value: "Sliced" },
		});
		fireEvent.click(within(variantForm).getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(updateIngredientVariant)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id, variantId: variant.id },
				body: expect.objectContaining({
					description: "Sliced",
					unit: variant.unit,
					servingSize: variant.servingSize,
				}),
			});
			expect(screen.getByLabelText("Description")).toHaveProperty(
				"value",
				"Sliced",
			);
		});
		expect(screen.queryByText("1 unsaved change")).toBeNull();
	});

	test("disables variant inputs while saving", async () => {
		// given
		const variant = ingredientVariantFactory.build({
			id: "whole-id",
			description: "Whole",
			calories: 100,
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [variant],
		});
		type UpdateResult = {
			data: typeof variant;
			error: undefined;
			request: Request;
			response: Response;
		};
		let resolveUpdate!: (value: UpdateResult) => void;
		vi.mocked(updateIngredientVariant).mockImplementation(
			() =>
				new Promise<UpdateResult>((resolve) => {
					resolveUpdate = resolve;
				}),
		);
		renderPage(ingredientDto);
		const variantForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});

		// when
		fireEvent.change(within(variantForm).getByLabelText("Calories"), {
			target: { value: "200" },
		});
		fireEvent.click(within(variantForm).getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => expect(resolveUpdate).toBeDefined());
		expect(within(variantForm).getByLabelText("Description")).toHaveProperty(
			"disabled",
			true,
		);
		expect(within(variantForm).getByLabelText("Calories")).toHaveProperty(
			"disabled",
			true,
		);
		expect(
			within(variantForm).getByRole("button", { name: "Delete" }),
		).toHaveProperty("disabled", true);

		resolveUpdate({
			data: { ...variant, calories: 200 },
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		await waitFor(() =>
			expect(within(variantForm).getByLabelText("Calories")).toHaveProperty(
				"disabled",
				false,
			),
		);
	});

	test("deletes an ingredient variant after confirmation", async () => {
		// given
		const variant = ingredientVariantFactory.build({
			id: "whole-id",
			description: "Whole",
			defaultVariant: true,
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [variant],
		});
		vi.mocked(deleteIngredientVariant).mockResolvedValue({
			data: undefined,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		const variantForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});

		// when
		fireEvent.click(
			within(variantForm).getByRole("button", { name: "Delete" }),
		);
		const dialog = screen.getByRole("dialog");
		expect(screen.getByText(/Permanently delete variant "Whole"/)).toBeTruthy();
		fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(deleteIngredientVariant)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id, variantId: variant.id },
			});
			expect(
				screen.queryByRole("form", { name: "Ingredient variant: Whole" }),
			).toBeNull();
			const defaultVariantSelector = screen.getByRole("combobox", {
				name: "Default variant",
			});
			fireEvent.mouseDown(defaultVariantSelector);
			expect(screen.getByRole("option", { name: "None" })).toBeTruthy();
		});
	});

	test("keeps the variant deletion dialog open when deletion fails", async () => {
		// given
		const variant = ingredientVariantFactory.build({
			id: "whole-id",
			description: "Whole",
		});
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: [variant],
		});
		vi.mocked(deleteIngredientVariant).mockResolvedValue({
			data: undefined,
			error: { message: "Variant is still in use" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		const variantForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});

		// when
		fireEvent.click(
			within(variantForm).getByRole("button", { name: "Delete" }),
		);
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Delete",
			}),
		);

		// then
		await waitFor(() => {
			expect(screen.getByRole("dialog")).toBeTruthy();
			expect(screen.getByText("Variant is still in use")).toBeTruthy();
		});
	});

	test("saves variants before the ingredient in Save all", async () => {
		// given
		const variants = ingredientVariantFactory.buildList(2, {
			unit: "GRAM",
			servingSize: 100,
		});
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: variants,
		});
		vi.mocked(updateIngredientVariant).mockImplementation(async ({ path }) => {
			const variant = variants.find((item) => item.id === path.variantId);
			if (variant === undefined) throw new Error("Variant not found");

			return {
				data: { ...variant, description: `${variant.description} updated` },
				error: undefined,
				request: new Request("http://localhost"),
				response: new Response(),
			};
		});
		vi.mocked(updateIngredient).mockResolvedValue({
			data: { ...ingredientDto, name: "Updated bread" },
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Updated bread" },
		});
		for (const variant of variants) {
			const variantForm = screen.getByRole("form", {
				name: `Ingredient variant: ${variant.description}`,
			});
			fireEvent.change(within(variantForm).getByLabelText("Description"), {
				target: { value: `${variant.description} updated` },
			});
		}
		await waitFor(() => {
			expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
				"disabled",
				false,
			);
		});
		fireEvent.click(screen.getByRole("button", { name: "Save all" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(updateIngredientVariant)).toHaveBeenCalledTimes(2);
			expect(vi.mocked(updateIngredient)).toHaveBeenCalledOnce();
		});
		const variantCallOrder = vi.mocked(updateIngredientVariant).mock
			.invocationCallOrder;
		const ingredientCallOrder =
			vi.mocked(updateIngredient).mock.invocationCallOrder[0];
		expect(Math.max(...variantCallOrder)).toBeLessThan(ingredientCallOrder);
	});

	test("does not save the ingredient when a variant save fails", async () => {
		// given
		const variant = ingredientVariantFactory.build({
			id: "whole-id",
			description: "Whole",
			unit: "GRAM",
			servingSize: 100,
		});
		const ingredientDto = ingredientFactory.build({
			name: "Bread",
			ingredientVariants: [variant],
		});
		vi.mocked(updateIngredientVariant).mockResolvedValue({
			data: undefined,
			error: { message: "Variant unavailable" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		vi.mocked(updateIngredient).mockClear();
		renderPage(ingredientDto);
		const variantForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Updated bread" },
		});
		fireEvent.change(within(variantForm).getByLabelText("Description"), {
			target: { value: "Updated whole" },
		});
		await waitFor(() => {
			expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
				"disabled",
				false,
			);
		});
		fireEvent.click(screen.getByRole("button", { name: "Save all" }));

		// then
		await waitFor(() => {
			expect(screen.getByText("Variant unavailable")).toBeTruthy();
			expect(
				screen.getByText(
					"Some variant changes could not be saved. Review the highlighted variants.",
				),
			).toBeTruthy();
		});
		expect(vi.mocked(updateIngredient)).not.toHaveBeenCalled();
	});

	test("blocks Save all when variant descriptions are duplicated", async () => {
		// given
		const variants = [
			ingredientVariantFactory.build({ id: "whole-id", description: "Whole" }),
			ingredientVariantFactory.build({
				id: "sliced-id",
				description: "Sliced",
			}),
		];
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: variants,
		});
		renderPage(ingredientDto);

		// when
		const slicedForm = screen.getByRole("form", {
			name: "Ingredient variant: Sliced",
		});
		fireEvent.change(within(slicedForm).getByLabelText("Description"), {
			target: { value: "Whole" },
		});

		// then
		await waitFor(() => {
			expect(
				within(slicedForm).getByText(
					"Description must be unique for this ingredient",
				),
			).toBeTruthy();
		});
		expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("blocks Save all when variant descriptions depend on save order", async () => {
		// given
		const variants = [
			ingredientVariantFactory.build({ id: "whole-id", description: "Whole" }),
			ingredientVariantFactory.build({
				id: "sliced-id",
				description: "Sliced",
			}),
		];
		const ingredientDto = ingredientFactory.build({
			ingredientVariants: variants,
		});
		vi.mocked(updateIngredientVariant).mockClear();
		renderPage(ingredientDto);

		// when
		const wholeForm = screen.getByRole("form", {
			name: "Ingredient variant: Whole",
		});
		const slicedForm = screen.getByRole("form", {
			name: "Ingredient variant: Sliced",
		});
		fireEvent.change(within(wholeForm).getByLabelText("Description"), {
			target: { value: "Sliced" },
		});
		fireEvent.change(within(slicedForm).getByLabelText("Description"), {
			target: { value: "Whole" },
		});

		// then
		await waitFor(() =>
			expect(
				screen.getByText(
					"These variant description changes depend on save order. Save them one at a time.",
				),
			).toBeTruthy(),
		);
		expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(vi.mocked(updateIngredientVariant)).not.toHaveBeenCalled();
	});

	test("disables Save when the shared page form is invalid", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "  " },
		});

		// then
		expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			true,
		);
	});

	test("enables Save only after a valid value changes", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Wheat flour" },
		});

		// then
		expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			false,
		);
	});

	test("resets changed values to the initial form state without submitting", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		vi.mocked(updateIngredient).mockClear();
		renderPage(ingredientDto);
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Whole wheat flour" },
		});

		// when
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));

		// then
		expect(screen.getByLabelText("Name")).toHaveProperty("value", "Flour");
		expect(vi.mocked(updateIngredient)).not.toHaveBeenCalled();
	});

	test("saves in place and uses the response as the new form baseline", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		const updatedIngredientDto: IngredientDto = {
			...ingredientDto,
			name: "Wheat flour",
		};
		vi.mocked(updateIngredient).mockResolvedValue({
			data: updatedIngredientDto,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Wheat flour" },
		});
		fireEvent.click(
			within(screen.getByRole("form", { name: "Ingredient" })).getByRole(
				"button",
				{ name: "Save" },
			),
		);

		// then
		await waitFor(() => {
			expect(screen.getByLabelText("Name")).toHaveProperty(
				"value",
				"Wheat flour",
			);
		});
		expect(vi.mocked(updateIngredient)).toHaveBeenCalledWith(
			expect.objectContaining({
				path: { ingredientId: ingredientDto.id },
				body: expect.objectContaining({ name: "Wheat flour" }),
			}),
		);
		expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
			"disabled",
			true,
		);

		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Whole wheat flour" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Reset" }));

		expect(screen.getByLabelText("Name")).toHaveProperty(
			"value",
			"Wheat flour",
		);
	});

	test("submits conversion and default variant values from the shared form", async () => {
		// given
		const defaultVariant = ingredientVariantFactory.build({
			description: "Whole",
		});
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [defaultVariant],
		});
		vi.mocked(updateIngredient).mockResolvedValue({
			data: ingredientDto,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Weight amount"), {
			target: { value: "2" },
		});
		fireEvent.change(screen.getByLabelText("Volume amount"), {
			target: { value: "5" },
		});
		fireEvent.mouseDown(
			screen.getByRole("combobox", { name: "Default variant" }),
		);
		fireEvent.click(screen.getByRole("option", { name: "Whole" }));
		fireEvent.click(
			within(screen.getByRole("form", { name: "Ingredient" })).getByRole(
				"button",
				{ name: "Save" },
			),
		);

		// then
		await waitFor(() => {
			expect(vi.mocked(updateIngredient)).toHaveBeenCalledWith(
				expect.objectContaining({
					body: {
						name: "Flour",
						conversionWeightAmount: 2,
						conversionVolumeAmount: 5,
						conversionWeightUnit: "GRAM",
						conversionVolumeUnit: "MILLILITER",
						defaultVariantId: defaultVariant.id,
					},
				}),
			);
		});
	});

	test("shows the error message when the update fails", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		vi.mocked(updateIngredient).mockResolvedValue({
			data: undefined,
			error: { message: "Name already in use" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Wheat flour" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => {
			expect(screen.getByText("Name already in use")).toBeTruthy();
		});
	});

	test("calls onCancel when cancel is clicked", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		const onCancel = vi.fn();

		// when
		renderPage(ingredientDto, onCancel);
		fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

		// then
		expect(onCancel).toHaveBeenCalledOnce();
	});

	test("shows the delete action only for an existing ingredient", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});

		// when
		renderPage(ingredientDto);

		// then
		expect(
			within(screen.getByRole("region", { name: "Form actions" })).getByRole(
				"button",
				{ name: "Delete" },
			),
		).toBeTruthy();

		cleanup();
		renderCreatePage();
		expect(
			within(screen.getByRole("region", { name: "Form actions" })).queryByRole(
				"button",
				{ name: "Delete" },
			),
		).toBeNull();
	});

	test("opens a confirmation dialog for permanent deletion", () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		renderPage(ingredientDto);

		// when
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));

		// then
		const dialog = screen.getByRole("dialog");
		expect(dialog).toBeTruthy();
		expect(screen.getByText(/Permanently delete "Flour"/)).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Delete" })).toBeTruthy();
		expect(within(dialog).queryByText("Cancel")).toBeNull();
		expect(within(dialog).queryByText("Delete")).toBeNull();
	});

	test("cancels deletion without calling the API", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));

		// when
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Cancel",
			}),
		);

		// then
		expect(vi.mocked(deleteIngredient)).not.toHaveBeenCalled();
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	test("deletes the ingredient and forwards the success callback", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		const onDeleted = vi.fn();
		vi.mocked(deleteIngredient).mockResolvedValue({
			data: undefined,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto, vi.fn(), onDeleted);
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));

		// when
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Delete",
			}),
		);

		// then
		await waitFor(() => {
			expect(vi.mocked(deleteIngredient)).toHaveBeenCalledWith({
				path: { ingredientId: ingredientDto.id },
			});
			expect(onDeleted).toHaveBeenCalledOnce();
		});
	});

	test("keeps the confirmation dialog open when deletion fails", async () => {
		// given
		const ingredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		vi.mocked(deleteIngredient).mockResolvedValue({
			data: undefined,
			error: { message: "Ingredient is still in use" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderPage(ingredientDto);
		fireEvent.click(screen.getByRole("button", { name: "Delete" }));

		// when
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: "Delete",
			}),
		);

		// then
		await waitFor(() => {
			expect(screen.getByRole("dialog")).toBeTruthy();
			expect(screen.getByText("Ingredient is still in use")).toBeTruthy();
		});
		expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty(
			"disabled",
			false,
		);
	});

	test("renders a blank create form with a None default variant option", () => {
		// when
		renderCreatePage();

		// then
		expect(screen.getByLabelText("Name")).toHaveProperty("value", "");
		const defaultVariantSelector = screen.getByRole("combobox", {
			name: "Default variant",
		});
		expect(defaultVariantSelector.textContent).not.toContain("None");
		fireEvent.mouseDown(defaultVariantSelector);
		expect(screen.getByRole("option", { name: "None" })).toBeTruthy();
	});

	test("creates an ingredient and forwards the response", async () => {
		// given
		const createdIngredientDto = ingredientFactory.build({
			name: "Flour",
			ingredientVariants: [],
		});
		const onCreated = vi.fn();
		vi.mocked(createIngredient).mockResolvedValue({
			data: createdIngredientDto,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderCreatePage(vi.fn(), onCreated);

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Flour" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => {
			expect(vi.mocked(createIngredient)).toHaveBeenCalledWith({
				body: {
					name: "Flour",
					conversionWeightAmount: undefined,
					conversionVolumeAmount: undefined,
					conversionWeightUnit: undefined,
					conversionVolumeUnit: undefined,
					defaultVariantId: undefined,
				},
			});
		});
		expect(onCreated).toHaveBeenCalledWith(createdIngredientDto);
	});

	describe("creating an ingredient with variants and custom units", () => {
		const success = <T,>(data: T) => ({
			data,
			error: undefined,
			request: new Request("http://localhost"),
			response: new Response(),
		});

		const setup = () => {
			const variant = ingredientVariantFactory.build({
				description: "Unsalted",
				defaultVariant: false,
			});
			const customUnit = customUnitFactory.build({ name: "Stick" });
			let stored = ingredientFactory.build({
				name: "Butter",
				ingredientVariants: [],
				customUnits: [],
			});
			vi.mocked(createIngredient).mockImplementation((async () =>
				success(stored)) as never);
			vi.mocked(getIngredient).mockImplementation((async () =>
				success(stored)) as never);
			vi.mocked(addIngredientVariant).mockImplementation((async () => {
				stored = { ...stored, ingredientVariants: [variant] };
				return success(variant);
			}) as never);
			vi.mocked(addCustomUnit).mockImplementation((async () => {
				stored = { ...stored, customUnits: [customUnit] };
				return success(customUnit);
			}) as never);
			vi.mocked(updateIngredient).mockImplementation((async () => {
				stored = {
					...stored,
					ingredientVariants: [{ ...variant, defaultVariant: true }],
				};
				return success(stored);
			}) as never);
			const onCreated = vi.fn();
			renderCreatePage(vi.fn(), onCreated);
			return { ingredientId: stored.id, onCreated, variant };
		};

		const addDrafts = () => {
			fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
			fireEvent.change(screen.getByLabelText("Description"), {
				target: { value: "Unsalted" },
			});
			fireEvent.click(screen.getByRole("button", { name: "Add custom unit" }));
			fireEvent.change(
				within(
					screen.getByRole("form", { name: /Ingredient custom unit:/ }),
				).getByLabelText("Name"),
				{ target: { value: "Stick" } },
			);
		};

		const fillIngredientForm = () => {
			fireEvent.change(
				within(screen.getByRole("form", { name: "Ingredient" })).getByLabelText(
					"Name",
				),
				{ target: { value: "Butter" } },
			);
		};

		const selectDraftAsDefault = () => {
			fireEvent.mouseDown(
				screen.getByRole("combobox", { name: "Default variant" }),
			);
			fireEvent.click(screen.getByRole("option", { name: "Unsalted" }));
		};

		const saveAll = () =>
			fireEvent.click(screen.getByRole("button", { name: "Save all" }));

		test("saves everything, including the default variant, in one Save all", async () => {
			// given
			const { ingredientId, onCreated, variant } = setup();
			fillIngredientForm();
			addDrafts();
			selectDraftAsDefault();

			// when
			saveAll();

			// then
			await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
			expect(vi.mocked(createIngredient)).toHaveBeenCalledTimes(1);
			expect(vi.mocked(createIngredient)).toHaveBeenCalledWith({
				body: expect.objectContaining({
					name: "Butter",
					defaultVariantId: undefined,
				}),
			});
			expect(vi.mocked(addIngredientVariant)).toHaveBeenCalledWith(
				expect.objectContaining({ path: { ingredientId } }),
			);
			expect(vi.mocked(addCustomUnit)).toHaveBeenCalledWith(
				expect.objectContaining({ path: { ingredientId } }),
			);
			expect(vi.mocked(updateIngredient)).toHaveBeenCalledWith({
				path: { ingredientId },
				body: expect.objectContaining({ defaultVariantId: variant.id }),
			});
			expect(onCreated.mock.calls[0]?.[0].ingredientVariants).toEqual([
				{ ...variant, defaultVariant: true },
			]);
		});

		test("retries only the failed parts without creating the ingredient twice", async () => {
			// given
			const { onCreated } = setup();
			vi.mocked(addIngredientVariant).mockResolvedValueOnce({
				data: undefined,
				error: { message: "Variant failed" },
				request: new Request("http://localhost"),
				response: new Response(),
			});
			fillIngredientForm();
			addDrafts();
			selectDraftAsDefault();

			// when
			saveAll();

			// then
			expect(await screen.findByText("Variant failed")).toBeTruthy();
			await waitFor(() =>
				expect(screen.getByRole("button", { name: "Save all" })).toHaveProperty(
					"disabled",
					false,
				),
			);
			expect(onCreated).not.toHaveBeenCalled();
			expect(screen.getByLabelText("Description")).toHaveProperty(
				"value",
				"Unsalted",
			);

			// when
			saveAll();

			// then
			await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
			expect(vi.mocked(createIngredient)).toHaveBeenCalledTimes(1);
			expect(vi.mocked(addIngredientVariant)).toHaveBeenCalledTimes(2);
			expect(vi.mocked(addCustomUnit)).toHaveBeenCalledTimes(1);
		});

		test("keeps drafts when only the ingredient is saved", async () => {
			// given
			const { onCreated } = setup();
			fillIngredientForm();
			addDrafts();
			const variantSave = () =>
				within(
					screen.getByRole("form", { name: "Ingredient variant: Unsalted" }),
				).getByRole("button", { name: "Save" });
			expect(variantSave()).toHaveProperty("disabled", true);

			// when
			fireEvent.click(
				within(screen.getByRole("form", { name: "Ingredient" })).getByRole(
					"button",
					{ name: "Save" },
				),
			);

			// then
			await waitFor(() =>
				expect(variantSave()).toHaveProperty("disabled", false),
			);
			expect(onCreated).not.toHaveBeenCalled();
		});

		test("does not save drafts while the ingredient name is missing", async () => {
			// given
			setup();
			addDrafts();

			// when
			saveAll();

			// then
			expect(await screen.findByText("Name is required")).toBeTruthy();
			expect(vi.mocked(createIngredient)).not.toHaveBeenCalled();
			expect(vi.mocked(addIngredientVariant)).not.toHaveBeenCalled();
		});
	});

	test("shows the error message when creation fails", async () => {
		// given
		vi.mocked(createIngredient).mockResolvedValue({
			data: undefined,
			error: { message: "Name already in use" },
			request: new Request("http://localhost"),
			response: new Response(),
		});
		renderCreatePage();

		// when
		fireEvent.change(screen.getByLabelText("Name"), {
			target: { value: "Flour" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save" }));

		// then
		await waitFor(() => {
			expect(screen.getByText("Name already in use")).toBeTruthy();
		});
	});
});
