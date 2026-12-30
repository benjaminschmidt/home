import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import type { RecipeDto } from "home-api";
import {
	createRecipe,
	deleteRecipe,
	listIngredients,
	listLabels,
	listRecipes,
	updateRecipe,
} from "home-api";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { EditRecipePage } from "@/pages/recipe-edit/ui/EditRecipePage.tsx";
import {
	customUnitFactory,
	ingredientFactory,
	ingredientVariantFactory,
	recipeFactory,
	recipeIngredientFactory,
	subRecipeFactory,
} from "@/shared/testing";

vi.mock("home-api", async () => {
	const actual = await vi.importActual<typeof import("home-api")>("home-api");
	return {
		...actual,
		createRecipe: vi.fn(),
		deleteRecipe: vi.fn(),
		listIngredients: vi.fn(),
		listLabels: vi.fn(),
		listRecipes: vi.fn(),
		updateRecipe: vi.fn(),
	};
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

const responseContext = {
	request: new Request("http://localhost"),
	response: new Response(),
};

beforeEach(() => {
	vi.mocked(listLabels).mockResolvedValue({
		...responseContext,
		data: ["Quick", "Vegan"],
		error: undefined,
	});
});

const flour = recipeIngredientFactory.build({
	amount: 100,
	unit: "GRAM",
	ingredient: { name: "Flour" },
});
const milk = recipeIngredientFactory.build({
	amount: 200,
	unit: "MILLILITER",
	ingredient: { name: "Milk" },
});
const recipe = recipeFactory.build({
	name: "Pancakes",
	portions: 2,
	labels: ["Breakfast"],
	recipeIngredients: [flour, milk],
	recipeInstructions: [{ instruction: "Mix" }, { instruction: "Fry" }],
});

const renderEditPage = (recipeDto: RecipeDto = recipe) => {
	const onDeleted = vi.fn();
	const page = (dto: RecipeDto) => (
		<QueryClientProvider client={queryClient}>
			<EditRecipePage
				mode="edit"
				recipeDto={dto}
				onCancel={vi.fn()}
				onDeleted={onDeleted}
			/>
		</QueryClientProvider>
	);
	const queryClient = new QueryClient();
	const view = render(page(recipeDto));
	return {
		onDeleted,
		rerenderRecipe: (dto: RecipeDto) => view.rerender(page(dto)),
	};
};

const renderCreatePage = () => {
	const onCreated = vi.fn();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<EditRecipePage mode="create" onCancel={vi.fn()} onCreated={onCreated} />
		</QueryClientProvider>,
	);
	return { onCreated };
};

const button = (name: string) =>
	screen.getByRole<HTMLButtonElement>("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const values = (label: string) =>
	screen.queryAllByLabelText<HTMLInputElement>(label).map(({ value }) => value);
const type = (element: HTMLElement, value: string) =>
	fireEvent.change(element, { target: { value } });

describe("EditRecipePage", () => {
	test("prefills the form without unsaved changes", () => {
		// when
		renderEditPage();

		// then
		expect(values("Name")).toEqual(["Pancakes"]);
		expect(values("Portions")).toEqual(["2"]);
		expect(values("Ingredient")).toEqual(["Flour", "Milk"]);
		expect(values("Amount")).toEqual(["100", "200"]);
		expect(values("Instruction")).toEqual(["Mix", "Fry"]);
		expect(button("Save").disabled).toBe(true);
	});

	test("saves reordered, removed and added rows", async () => {
		// given
		const updatedRecipe = {
			...recipe,
			recipeIngredients: [milk, flour],
			recipeInstructions: [{ instruction: "Fry" }, { instruction: "Serve" }],
		};
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: updatedRecipe,
			error: undefined,
		});
		renderEditPage();

		// when
		click("Move ingredient 1 down");
		click("Remove step 1");
		click("Add step");
		type(screen.getAllByLabelText("Instruction")[1], "Serve");

		// then
		expect(values("Ingredient")).toEqual(["Milk", "Flour"]);
		expect(values("Amount")).toEqual(["200", "100"]);

		// when
		click("Save");

		// then
		await waitFor(() =>
			expect(screen.queryByText("Unsaved changes")).toBeNull(),
		);
		expect(updateRecipe).toHaveBeenCalledExactlyOnceWith({
			path: { recipeId: recipe.id },
			body: {
				name: "Pancakes",
				portions: 2,
				favorite: false,
				labels: ["Breakfast"],
				recipeIngredients: [
					{
						amount: 200,
						unit: "MILLILITER",
						ingredientVariantId: milk.ingredientVariantId,
					},
					{
						amount: 100,
						unit: "GRAM",
						ingredientVariantId: flour.ingredientVariantId,
					},
				],
				recipeInstructions: [{ instruction: "Fry" }, { instruction: "Serve" }],
			},
		});
		expect(values("Instruction")).toEqual(["Fry", "Serve"]);
	});

	test("saves a changed favorite", async () => {
		// given
		const favoriteRecipe = { ...recipe, favorite: true };
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		renderEditPage(favoriteRecipe);
		const favorite = screen.getByLabelText<HTMLInputElement>("Favorite");
		expect(favorite.checked).toBe(true);
		expect(button("Save").disabled).toBe(true);

		// when
		fireEvent.click(favorite);
		click("Save");

		// then
		await waitFor(() =>
			expect(screen.queryByText("Unsaved changes")).toBeNull(),
		);
		expect(updateRecipe).toHaveBeenCalledExactlyOnceWith({
			path: { recipeId: recipe.id },
			body: expect.objectContaining({ favorite: false }),
		});
		expect(favorite.checked).toBe(false);
	});

	test("saves a valid source link only", async () => {
		// given
		const sourceUrl = "https://recipes.example/pancakes";
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: { ...recipe, sourceUrl },
			error: undefined,
		});
		renderEditPage();
		const input = screen.getByLabelText("Source link");

		// when
		type(input, "recipes.example");

		// then
		expect(
			screen.getByText("Must be a link starting with http:// or https://"),
		).toBeTruthy();
		expect(button("Save").disabled).toBe(true);

		// when
		type(input, sourceUrl);
		click("Save");

		// then
		await waitFor(() =>
			expect(screen.queryByText("Unsaved changes")).toBeNull(),
		);
		expect(updateRecipe).toHaveBeenCalledExactlyOnceWith({
			path: { recipeId: recipe.id },
			body: expect.objectContaining({ sourceUrl }),
		});
		expect(values("Source link")).toEqual([sourceUrl]);
	});

	test("removes a cleared source link", async () => {
		// given
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		renderEditPage({ ...recipe, sourceUrl: "https://recipes.example" });

		// when
		type(screen.getByLabelText("Source link"), "");
		click("Save");

		// then
		await waitFor(() =>
			expect(screen.queryByText("Unsaved changes")).toBeNull(),
		);
		expect(updateRecipe).toHaveBeenCalledOnce();
		expect(
			vi.mocked(updateRecipe).mock.calls[0][0].body.sourceUrl,
		).toBeUndefined();
	});

	test("saves suggested, new and unconfirmed labels", async () => {
		// given
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		renderEditPage();
		const input = screen.getByRole("combobox", { name: "Labels" });

		// when
		input.focus();
		fireEvent.mouseDown(input);
		fireEvent.click(await screen.findByRole("option", { name: "Vegan" }));
		type(input, " Sweet ");
		fireEvent.keyDown(input, { key: "Enter" });
		type(input, "quick");
		fireEvent.blur(input);
		click("Save");

		// then
		await waitFor(() => expect(updateRecipe).toHaveBeenCalledOnce());
		expect(vi.mocked(updateRecipe).mock.calls[0][0].body.labels).toEqual([
			"Breakfast",
			"Vegan",
			"Sweet",
			"Quick",
		]);
	});

	test("has no unsaved changes after moving a row back", () => {
		// given
		renderEditPage();

		// when
		click("Move step 1 down");
		expect(button("Save").disabled).toBe(false);
		click("Move step 2 up");

		// then
		expect(button("Save").disabled).toBe(true);
	});

	test("blocks saving while a row is incomplete", () => {
		// given
		renderEditPage();

		// when
		click("Add ingredient");

		// then
		expect(button("Save").disabled).toBe(true);
		expect(screen.queryByText("Ingredient is required")).toBeNull();

		// when
		fireEvent.blur(screen.getAllByLabelText("Ingredient")[2]);

		// then
		expect(screen.getByText("Ingredient is required")).toBeTruthy();

		// when
		click("Remove ingredient 3");
		type(screen.getByLabelText("Name"), "Crepes");

		// then
		expect(button("Save").disabled).toBe(false);
	});

	test("removes the validation error together with its row", () => {
		// given
		renderEditPage();
		type(screen.getAllByLabelText("Amount")[0], "0");
		expect(screen.getByText("Must be a number greater than 0")).toBeTruthy();

		// when
		click("Move ingredient 1 down");
		click("Remove ingredient 2");

		// then
		expect(screen.queryByText("Must be a number greater than 0")).toBeNull();
		expect(button("Save").disabled).toBe(false);
	});

	test("discards all changes", () => {
		// given
		renderEditPage();
		type(screen.getByLabelText("Name"), "Crepes");
		click("Move ingredient 1 down");
		click("Remove step 1");

		// when
		click("Reset");

		// then
		expect(values("Name")).toEqual(["Pancakes"]);
		expect(values("Ingredient")).toEqual(["Flour", "Milk"]);
		expect(values("Instruction")).toEqual(["Mix", "Fry"]);
		expect(button("Save").disabled).toBe(true);
	});

	test("keeps unsaved changes when the recipe is refetched", () => {
		// given
		const { rerenderRecipe } = renderEditPage();
		type(screen.getByLabelText("Name"), "Crepes");

		// when
		rerenderRecipe({ ...recipe, name: "Waffles" });

		// then
		expect(values("Name")).toEqual(["Crepes"]);
	});

	test("resets the variant and unit when the ingredient changes", async () => {
		// given
		const customUnit = customUnitFactory.build({ name: "Slice" });
		const bread = recipeIngredientFactory.build({
			amount: 3,
			customUnitId: customUnit.id,
			ingredient: { name: "Bread", customUnits: [customUnit] },
		});
		const defaultVariant = ingredientVariantFactory.build({
			defaultVariant: true,
			description: "Salted",
			unit: "GRAM",
		});
		const butter = ingredientFactory.build({
			name: "Butter",
			ingredientVariants: [ingredientVariantFactory.build(), defaultVariant],
		});
		const withoutVariants = ingredientFactory.build({
			name: "Buttermilk",
			ingredientVariants: [],
		});
		vi.mocked(listIngredients).mockResolvedValue({
			...responseContext,
			data: [butter, withoutVariants],
			error: undefined,
		});
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		renderEditPage(recipeFactory.build({ recipeIngredients: [bread] }));
		expect(screen.getByText("Slice")).toBeTruthy();

		// when
		// Without the focus, the Autocomplete resets its input.
		screen.getByLabelText("Ingredient").focus();
		type(screen.getByLabelText("Ingredient"), "Butter");
		await waitFor(() =>
			expect(listIngredients).toHaveBeenCalledWith(
				expect.objectContaining({
					query: expect.objectContaining({ search: "Butter" }),
				}),
			),
		);
		const listbox = await screen.findByRole("listbox");
		const option = await within(listbox).findByRole("option", {
			name: "Butter",
		});

		// then
		expect(
			within(listbox)
				.getByRole("option", { name: "Buttermilk" })
				.getAttribute("aria-disabled"),
		).toBe("true");

		// when
		fireEvent.click(option);

		// then
		expect(values("Ingredient")).toEqual(["Butter"]);
		expect(screen.getByText("Salted")).toBeTruthy();
		expect(screen.queryByText("Slice")).toBeNull();

		// when
		click("Save");

		// then
		await waitFor(() => expect(updateRecipe).toHaveBeenCalledOnce());
		expect(
			vi.mocked(updateRecipe).mock.calls[0][0].body.recipeIngredients,
		).toStrictEqual([
			{ amount: 3, unit: "GRAM", ingredientVariantId: defaultVariant.id },
		]);
	});

	test("adds a sub-recipe but offers no recipe that contains the edited one", async () => {
		// given
		const guacamole = recipeFactory.build({ name: "Guacamole" });
		const brunch = recipeFactory.build({
			name: "Brunch",
			recipeIngredients: [{ amount: 1, subRecipe: recipe }],
		});
		vi.mocked(listRecipes).mockResolvedValue({
			...responseContext,
			data: [brunch, guacamole, recipe],
			error: undefined,
		});
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		renderEditPage();

		// when
		click("Add recipe");
		const row = within(screen.getByRole("group", { name: "Recipe 3" }));
		row.getByLabelText("Recipe").focus();
		fireEvent.mouseDown(row.getByLabelText("Recipe"));
		const option = await screen.findByRole("option", { name: "Guacamole" });

		// then
		for (const name of ["Brunch", "Pancakes"]) {
			expect(
				screen.getByRole("option", { name }).getAttribute("aria-disabled"),
			).toBe("true");
		}

		// when
		fireEvent.click(option);
		type(row.getByLabelText("Portions"), "1.5");
		click("Move recipe 3 up");
		click("Save");

		// then
		await waitFor(() => expect(updateRecipe).toHaveBeenCalledOnce());
		expect(
			vi.mocked(updateRecipe).mock.calls[0][0].body.recipeIngredients,
		).toStrictEqual([
			{
				amount: 100,
				unit: "GRAM",
				ingredientVariantId: flour.ingredientVariantId,
			},
			{ amount: 1.5, subRecipeId: guacamole.id },
			{
				amount: 200,
				unit: "MILLILITER",
				ingredientVariantId: milk.ingredientVariantId,
			},
		]);
	});

	test("moves and removes sub-recipes between ingredients", () => {
		// given
		// The section of the form has the same label as the pickers.
		const pickedRecipes = () =>
			screen
				.queryAllByRole<HTMLInputElement>("combobox", { name: "Recipe" })
				.map(({ value }) => value);
		renderEditPage(
			recipeFactory.build({
				recipeIngredients: [
					{ amount: 2, subRecipe: subRecipeFactory.build({ name: "Pesto" }) },
					flour,
				],
			}),
		);
		expect(pickedRecipes()).toEqual(["Pesto"]);

		// when
		click("Move recipe 1 down");

		// then
		expect(
			screen
				.getAllByRole("group", { name: /^(Ingredient|Recipe) \d$/ })
				.map((row) => row.getAttribute("aria-label")),
		).toEqual(["Ingredient 1", "Recipe 2"]);
		expect(pickedRecipes()).toEqual(["Pesto"]);
		expect(values("Ingredient")).toEqual(["Flour"]);

		// when
		click("Remove ingredient 1");

		// then
		expect(pickedRecipes()).toEqual(["Pesto"]);
		expect(values("Ingredient")).toEqual([]);
		expect(button("Save").disabled).toBe(false);
	});

	describe("with groups", () => {
		const salt = recipeIngredientFactory.build({
			unit: "GRAM",
			ingredient: { name: "Salt" },
		});
		const sugar = recipeIngredientFactory.build({
			unit: "GRAM",
			ingredient: { name: "Sugar" },
		});
		const cake = recipeFactory.build({
			recipeIngredients: [
				salt,
				{ ...flour, groupName: "Dough" },
				{ ...milk, groupName: "Dough" },
				{ ...sugar, groupName: "Icing" },
			],
		});

		// Group names and ingredients in the order in which they are displayed.
		const getRows = () =>
			screen
				.getAllByRole("group", { name: /^(Ingredient|Group) \d$/ })
				.map(
					(row) =>
						within(row).getByLabelText<HTMLInputElement>(
							/^(Ingredient|Group name)$/,
							{ selector: "input" },
						).value,
				);

		const saveAndGetGroups = async () => {
			vi.mocked(updateRecipe).mockResolvedValue({
				...responseContext,
				data: cake,
				error: undefined,
			});
			click("Save");
			await waitFor(() => expect(updateRecipe).toHaveBeenCalledOnce());
			return vi
				.mocked(updateRecipe)
				.mock.calls[0][0].body.recipeIngredients.map(
					({ groupName, ingredientVariantId }) => [
						groupName,
						ingredientVariantId,
					],
				);
		};

		test("adds a group at the end", async () => {
			// given
			renderEditPage();

			// when
			click("Add group");

			// then
			expect(
				screen.getByText("No ingredients in this group yet."),
			).toBeTruthy();
			expect(button("Save").disabled).toBe(true);

			// when
			type(screen.getByLabelText("Group name"), " Batter ");
			click("Move ingredient 2 down");

			// then
			expect(
				screen.queryByText("No ingredients in this group yet."),
			).toBeNull();
			expect(await saveAndGetGroups()).toEqual([
				[undefined, flour.ingredientVariantId],
				["Batter", milk.ingredientVariantId],
			]);
		});

		test("adds an ingredient to the end of a group", () => {
			// given
			renderEditPage(cake);

			// when
			fireEvent.click(
				within(screen.getByRole("group", { name: "Add to group 1" })).getByRole(
					"button",
					{ name: "Add ingredient" },
				),
			);

			// then
			expect(getRows()).toEqual([
				"Salt",
				"Dough",
				"Flour",
				"Milk",
				"",
				"Icing",
				"Sugar",
			]);
		});

		test("moves ingredients across the borders of groups", async () => {
			// given
			renderEditPage(cake);

			// when
			click("Move ingredient 2 up");
			click("Move ingredient 3 down");

			// then
			expect(getRows()).toEqual([
				"Salt",
				"Flour",
				"Dough",
				"Icing",
				"Milk",
				"Sugar",
			]);
			expect(button("Save").disabled).toBe(true);

			// when
			click("Remove group 1");

			// then
			expect(await saveAndGetGroups()).toEqual([
				[undefined, salt.ingredientVariantId],
				[undefined, flour.ingredientVariantId],
				["Icing", milk.ingredientVariantId],
				["Icing", sugar.ingredientVariantId],
			]);
		});

		test("moves a group with its ingredients and their errors", () => {
			// given
			renderEditPage(cake);
			expect(button("Move group 1 up").disabled).toBe(true);
			expect(button("Move group 2 down").disabled).toBe(true);
			type(screen.getAllByLabelText("Amount")[1], "0");

			// when
			click("Move group 1 down");

			// then
			expect(getRows()).toEqual([
				"Salt",
				"Icing",
				"Sugar",
				"Dough",
				"Flour",
				"Milk",
			]);
			expect(
				within(screen.getByRole("group", { name: "Ingredient 3" })).getByText(
					"Must be a number greater than 0",
				),
			).toBeTruthy();

			// when
			type(screen.getAllByLabelText("Amount")[2], "100");
			click("Move group 2 up");

			// then
			expect(button("Save").disabled).toBe(true);
			expect(getRows()).toEqual([
				"Salt",
				"Dough",
				"Flour",
				"Milk",
				"Icing",
				"Sugar",
			]);
		});

		test("keeps the error at its ingredient when other rows change", async () => {
			// given
			const expectErrorAt = (ingredient: string) => {
				const error = screen.getByText("Must be a number greater than 0");
				expect(
					within(
						screen.getByRole("group", { name: ingredient }),
					).getByLabelText<HTMLInputElement>("Ingredient", {
						selector: "input",
					}).value,
				).toBe("Milk");
				expect(
					screen.getByRole("group", { name: ingredient }).contains(error),
				).toBe(true);
			};
			renderEditPage(cake);
			type(screen.getAllByLabelText("Amount")[2], "0");
			expectErrorAt("Ingredient 3");

			// when / then
			click("Move ingredient 3 down");
			expectErrorAt("Ingredient 3");
			click("Move ingredient 3 down");
			expectErrorAt("Ingredient 4");
			click("Move ingredient 4 up");
			click("Move ingredient 3 up");
			expectErrorAt("Ingredient 3");
			click("Remove group 1");
			await waitFor(() => expectErrorAt("Ingredient 3"));
			click("Remove ingredient 1");
			await waitFor(() => expectErrorAt("Ingredient 2"));
		});

		test("keeps the error at its ingredient when a row is inserted", () => {
			// given
			renderEditPage(cake);
			type(screen.getAllByLabelText("Amount")[3], "0");

			// when
			fireEvent.click(
				screen.getAllByRole("button", { name: "Add ingredient" })[0],
			);

			// then
			expect(
				within(screen.getByRole("group", { name: "Ingredient 5" })).getByText(
					"Must be a number greater than 0",
				),
			).toBeTruthy();
			// The new row has not been touched yet.
			expect(
				screen.getAllByText("Must be a number greater than 0"),
			).toHaveLength(1);
			expect(screen.queryByText("Ingredient is required")).toBeNull();
		});

		test("keeps the ingredients of a removed group", async () => {
			// given
			renderEditPage(cake);

			// when
			click("Remove group 2");

			// then
			expect(await saveAndGetGroups()).toEqual([
				[undefined, salt.ingredientVariantId],
				["Dough", flour.ingredientVariantId],
				["Dough", milk.ingredientVariantId],
				["Dough", sugar.ingredientVariantId],
			]);
		});

		test("rejects a name that is already used", () => {
			// given
			renderEditPage(cake);

			// when
			type(screen.getAllByLabelText("Group name")[1], "Dough");

			// then
			expect(screen.getByText("Group name is already used")).toBeTruthy();
			expect(button("Save").disabled).toBe(true);
		});
	});

	test("shows a save error and keeps the changes", async () => {
		// given
		vi.mocked(updateRecipe).mockResolvedValue({
			...responseContext,
			data: undefined,
			error: { message: "The request conflicts with existing data." },
		});
		renderEditPage();
		type(screen.getByLabelText("Name"), "Waffles");

		// when
		click("Save");

		// then
		expect(
			await screen.findByText("The request conflicts with existing data."),
		).toBeTruthy();
		expect(values("Name")).toEqual(["Waffles"]);
		expect(button("Save").disabled).toBe(false);
	});

	test("adds rows to empty lists", () => {
		// given
		renderCreatePage();

		// when
		click("Add ingredient");
		click("Add ingredient");
		click("Add step");

		// then
		expect(values("Ingredient")).toEqual(["", ""]);
		expect(values("Instruction")).toEqual([""]);
	});

	test("creates a recipe", async () => {
		// given
		vi.mocked(createRecipe).mockResolvedValue({
			...responseContext,
			data: recipe,
			error: undefined,
		});
		const { onCreated } = renderCreatePage();
		expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();

		// when
		type(screen.getByLabelText("Name"), "Pancakes");
		click("Save");

		// then
		await waitFor(() => expect(onCreated).toHaveBeenCalledWith(recipe));
		expect(createRecipe).toHaveBeenCalledWith({
			body: {
				name: "Pancakes",
				portions: 1,
				favorite: false,
				labels: [],
				recipeIngredients: [],
				recipeInstructions: [],
			},
		});
	});

	test("deletes the recipe after confirmation", async () => {
		// given
		vi.mocked(deleteRecipe).mockResolvedValue({
			...responseContext,
			data: undefined,
			error: undefined,
		});
		const { onDeleted } = renderEditPage();

		// when
		click("Delete");
		const dialog = screen.getByRole("dialog");
		expect(deleteRecipe).not.toHaveBeenCalled();
		fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

		// then
		await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
		expect(deleteRecipe).toHaveBeenCalledWith({
			path: { recipeId: recipe.id },
		});
	});
});
