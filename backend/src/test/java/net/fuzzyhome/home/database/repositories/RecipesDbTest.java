package net.fuzzyhome.home.database.repositories;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.Ingredient;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Label;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import net.fuzzyhome.home.database.enums.GenericUnit;
import org.instancio.Instancio;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchException;
import static org.assertj.core.api.Assertions.tuple;
import static org.instancio.Select.field;

@AutoConfigureEmbeddedDatabase
@DataJpaTest
class RecipesDbTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private IngredientRepository ingredientRepository;

    @Autowired
    private IngredientVariantRepository ingredientVariantRepository;

    @Autowired
    private LabelRepository labelRepository;

    @Autowired
    private RecipeRepository recipeRepository;

    private CustomUnit customUnit;
    private IngredientVariant ingredientVariant;

    @BeforeEach
    void setUp() {
        customUnit = Instancio.of(CustomUnit.class)
            .ignore(field(CustomUnit::getId))
            .ignore(field(CustomUnit::getIngredient))
            .create();
        ingredientVariant = Instancio.of(IngredientVariant.class)
            .ignore(field(IngredientVariant::getId))
            .ignore(field(IngredientVariant::getIngredient))
            .create();
        final var ingredient = Instancio.of(Ingredient.class)
            .ignore(field(Ingredient::getId))
            .set(field(Ingredient::getCustomUnits), List.of(customUnit))
            .set(field(Ingredient::getIngredientVariants), List.of(ingredientVariant))
            .create();
        customUnit.setIngredient(ingredient);
        ingredientVariant.setIngredient(ingredient);
        ingredientRepository.saveAndFlush(ingredient);
    }

    @Test
    void recipe_gets_created_with_ordered_ingredients_and_instructions() {
        // given
        final var recipe = createRecipe(
            List.of(createIngredient(2, 1.5, null, customUnit), createIngredient(1, 200.0, GenericUnit.GRAM, null)),
            List.of(createInstruction(2, "Bake"), createInstruction(1, "Mix"))
        );

        // when
        recipeRepository.saveAndFlush(recipe);
        final var result = reload(recipe);

        // then
        assertThat(result.getName()).isEqualTo("Cake");
        assertThat(result.getPortions()).isEqualTo(4);
        assertThat(result.getFavorite()).isTrue();
        assertThat(result.getRecipeIngredients())
            .extracting(
                RecipeIngredient::getSortOrder,
                RecipeIngredient::getAmount,
                RecipeIngredient::getUnit,
                RecipeIngredient::getCustomUnit,
                RecipeIngredient::getIngredientVariant
            )
            .containsExactly(
                tuple(1, 200.0, GenericUnit.GRAM, null, ingredientVariant),
                tuple(2, 1.5, null, customUnit, ingredientVariant)
            );
        assertThat(result.getRecipeInstructions())
            .extracting(RecipeInstruction::getStepNumber, RecipeInstruction::getInstruction)
            .containsExactly(tuple(1, "Mix"), tuple(2, "Bake"));
    }

    @Test
    void duplicate_recipe_name_cannot_be_created() {
        // given
        recipeRepository.saveAndFlush(createRecipe(List.of(), List.of()));

        // when / then
        assertSaveViolates(createRecipe(List.of(), List.of()), "uc_recipe_name");
    }

    @ParameterizedTest
    @ValueSource(ints = {0, -1})
    void non_positive_portions_are_rejected(final int portions) {
        // given
        final var recipe = createRecipe(List.of(), List.of());
        recipe.setPortions(portions);

        // when / then
        assertSaveViolates(recipe, "check_recipe_portions_positive");
    }

    @ParameterizedTest
    @ValueSource(doubles = {0, -1})
    void non_positive_amount_is_rejected(final double amount) {
        assertSaveViolates(
            createRecipe(List.of(createIngredient(1, amount, GenericUnit.GRAM, null)), List.of()),
            "check_recipeingredient_amount_positive"
        );
    }

    @Test
    void ingredient_with_generic_and_custom_unit_is_rejected() {
        assertSaveViolates(
            createRecipe(List.of(createIngredient(1, 1.0, GenericUnit.GRAM, customUnit)), List.of()),
            "check_recipeingredient_unit"
        );
    }

    @Test
    void ingredient_without_unit_is_rejected() {
        assertSaveViolates(
            createRecipe(List.of(createIngredient(1, 1.0, null, null)), List.of()),
            "check_recipeingredient_unit"
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  "})
    void blank_group_name_is_rejected(final String groupName) {
        // given
        final var line = createIngredient(1, 1.0, GenericUnit.GRAM, null);
        line.setGroupName(groupName);

        // when / then
        assertSaveViolates(
            createRecipe(List.of(line), List.of()),
            "check_recipeingredient_group_name_not_blank"
        );
    }

    @Test
    void ingredient_with_variant_and_sub_recipe_is_rejected() {
        // given
        final var line = createIngredient(1, 1.0, GenericUnit.GRAM, null);
        line.setSubRecipe(saveSubRecipe());

        // when / then
        assertSaveViolates(
            createRecipe(List.of(line), List.of()),
            "check_recipeingredient_variant_or_sub_recipe"
        );
    }

    @Test
    void ingredient_without_variant_and_sub_recipe_is_rejected() {
        assertSaveViolates(
            createRecipe(List.of(createSubRecipeLine(null)), List.of()),
            "check_recipeingredient_variant_or_sub_recipe"
        );
    }

    @Test
    void sub_recipe_with_unit_is_rejected() {
        // given
        final var line = createSubRecipeLine(saveSubRecipe());
        line.setUnit(GenericUnit.GRAM);

        // when / then
        assertSaveViolates(createRecipe(List.of(line), List.of()), "check_recipeingredient_unit");
    }

    @Test
    void recipe_cannot_be_its_own_sub_recipe() {
        // given
        final var line = createSubRecipeLine(null);
        final var recipe = createRecipe(List.of(line), List.of());
        line.setSubRecipe(recipe);

        // when / then
        assertSaveViolates(recipe, "check_recipeingredient_not_own_sub_recipe");
    }

    @Test
    void recipe_used_as_sub_recipe_is_found_and_cannot_be_deleted() {
        // given
        final var subRecipe = saveSubRecipe();
        final var subRecipeId = Objects.requireNonNull(subRecipe.getId());
        final var recipe = recipeRepository.saveAndFlush(createRecipe(
            List.of(createSubRecipeLine(subRecipe), createIngredient(2, 1.0, GenericUnit.GRAM, null)),
            List.of()
        ));
        entityManager.clear();

        // when
        final var usages = recipeRepository.findDistinctByRecipeIngredientsSubRecipeIdOrderByName(subRecipeId);
        entityManager.clear();
        final var exception = catchException(() -> {
            recipeRepository.deleteById(subRecipeId);
            recipeRepository.flush();
        });

        // then
        assertThat(usages).containsExactly(recipe);
        assertThat(exception).isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("fk_recipeingredient_on_subrecipe");
    }

    @Test
    void duplicate_sort_order_is_rejected() {
        // given
        recipeRepository.saveAndFlush(createRecipe(
            List.of(
                createIngredient(1, 1.0, GenericUnit.GRAM, null),
                createIngredient(1, 2.0, GenericUnit.GRAM, null)
            ),
            List.of()
        ));

        // when
        final var exception = catchException(this::checkDeferredConstraints);

        // then
        assertThat(exception).hasMessageContaining("uc_recipeingredient_sort_order_per_recipe");
    }

    @Test
    void duplicate_step_number_is_rejected() {
        // given
        recipeRepository.saveAndFlush(createRecipe(
            List.of(),
            List.of(createInstruction(1, "Mix"), createInstruction(1, "Bake"))
        ));

        // when
        final var exception = catchException(this::checkDeferredConstraints);

        // then
        assertThat(exception).hasMessageContaining("uc_recipeinstruction_step_number_per_recipe");
    }

    @Test
    void ingredients_and_instructions_can_be_reordered() {
        // given
        final var recipe = recipeRepository.saveAndFlush(createRecipe(
            List.of(
                createIngredient(1, 1.0, GenericUnit.GRAM, null),
                createIngredient(2, 2.0, GenericUnit.GRAM, null)
            ),
            List.of(createInstruction(1, "Mix"), createInstruction(2, "Bake"))
        ));
        final var persisted = reload(recipe);
        final var ingredients = Objects.requireNonNull(persisted.getRecipeIngredients());
        final var instructions = Objects.requireNonNull(persisted.getRecipeInstructions());

        // when
        ingredients.get(0).setSortOrder(2);
        ingredients.get(1).setSortOrder(1);
        instructions.get(0).setStepNumber(2);
        instructions.get(1).setStepNumber(1);
        recipeRepository.saveAndFlush(persisted);
        checkDeferredConstraints();
        final var result = reload(recipe);

        // then
        assertThat(result.getRecipeIngredients()).extracting(RecipeIngredient::getAmount)
            .containsExactly(2.0, 1.0);
        assertThat(result.getRecipeInstructions()).extracting(RecipeInstruction::getInstruction)
            .containsExactly("Bake", "Mix");
    }

    @Test
    void deleting_recipe_removes_children_but_keeps_ingredient() {
        // given
        final var recipe = recipeRepository.saveAndFlush(createRecipe(
            List.of(createIngredient(1, 1.0, null, customUnit)),
            List.of(createInstruction(1, "Mix"))
        ));

        // when
        recipeRepository.delete(reload(recipe));
        recipeRepository.flush();
        entityManager.clear();

        // then
        assertThat(recipeRepository.findAll()).isEmpty();
        assertThat(entityManager.createQuery("FROM RecipeIngredient", RecipeIngredient.class).getResultList())
            .isEmpty();
        assertThat(entityManager.createQuery("FROM RecipeInstruction", RecipeInstruction.class).getResultList())
            .isEmpty();
        assertThat(ingredientVariantRepository.findAll()).containsExactly(ingredientVariant);
        assertThat(entityManager.find(CustomUnit.class, customUnit.getId())).isEqualTo(customUnit);
    }

    @Test
    void ingredient_used_in_recipe_cannot_be_deleted() {
        // given
        recipeRepository.saveAndFlush(createRecipe(
            List.of(createIngredient(1, 1.0, GenericUnit.GRAM, null)),
            List.of()
        ));
        entityManager.clear();
        final var ingredientId = Objects.requireNonNull(
            Objects.requireNonNull(ingredientVariant.getIngredient()).getId()
        );

        // when
        final var exception = catchException(() -> {
            ingredientRepository.deleteById(ingredientId);
            ingredientRepository.flush();
        });

        // then
        assertThat(exception).isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("fk_recipeingredient_on_ingredientvariant");
    }

    @Test
    void labels_are_saved_and_kept_until_unused() {
        // given
        final var quick = labelRepository.save(Label.builder().name("Quick").build());
        final var vegan = labelRepository.save(Label.builder().name("Vegan").build());
        labelRepository.save(Label.builder().name("Unused").build());
        final var recipe = createRecipe(List.of(), List.of());
        recipe.setLabels(Set.of(quick, vegan));
        recipeRepository.saveAndFlush(recipe);

        // when
        labelRepository.deleteUnused();

        // then
        assertThat(reload(recipe).getLabels()).containsExactlyInAnyOrder(quick, vegan);
        assertThat(labelRepository.findAll()).containsExactlyInAnyOrder(quick, vegan);

        // when
        recipeRepository.deleteById(Objects.requireNonNull(recipe.getId()));
        labelRepository.deleteUnused();

        // then
        assertThat(labelRepository.findAll()).isEmpty();
    }

    @Test
    void label_names_are_unique_ignoring_case() {
        // given
        labelRepository.saveAndFlush(Label.builder().name("Quick").build());

        // when
        final var exception = catchException(
            () -> labelRepository.saveAndFlush(Label.builder().name("quick").build())
        );

        // then
        assertThat(exception).isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining("uc_label_name");
    }

    private void assertSaveViolates(@NonNull final Recipe recipe, @NonNull final String constraint) {
        final var exception = catchException(() -> recipeRepository.saveAndFlush(recipe));

        assertThat(exception).isInstanceOf(DataIntegrityViolationException.class)
            .hasMessageContaining(constraint);
    }

    /**
     * Deferred constraints are normally checked on commit, but the test transaction gets rolled back.
     */
    private void checkDeferredConstraints() {
        entityManager.createNativeQuery("SET CONSTRAINTS ALL IMMEDIATE").executeUpdate();
    }

    @NonNull
    private Recipe reload(@NonNull final Recipe recipe) {
        entityManager.clear();
        return recipeRepository.findById(Objects.requireNonNull(recipe.getId())).orElseThrow();
    }

    @NonNull
    private Recipe createRecipe(
        @NonNull final List<RecipeIngredient> ingredients,
        @NonNull final List<RecipeInstruction> instructions
    ) {
        final var recipe = Recipe.builder()
            .name("Cake")
            .portions(4)
            .favorite(true)
            .recipeIngredients(ingredients)
            .recipeInstructions(instructions)
            .build();
        ingredients.forEach(ingredient -> ingredient.setRecipe(recipe));
        instructions.forEach(instruction -> instruction.setRecipe(recipe));
        return recipe;
    }

    @NonNull
    private RecipeIngredient createIngredient(
        final int sortOrder,
        final double amount,
        @Nullable final GenericUnit unit,
        @Nullable final CustomUnit customUnit
    ) {
        return RecipeIngredient.builder()
            .sortOrder(sortOrder)
            .amount(amount)
            .unit(unit)
            .customUnit(customUnit)
            .ingredientVariant(ingredientVariant)
            .build();
    }

    @NonNull
    private RecipeIngredient createSubRecipeLine(@Nullable final Recipe subRecipe) {
        return RecipeIngredient.builder().sortOrder(1).amount(1.0).subRecipe(subRecipe).build();
    }

    @NonNull
    private Recipe saveSubRecipe() {
        return recipeRepository.saveAndFlush(
            Recipe.builder().name("Frosting").portions(2).favorite(false).build()
        );
    }

    @NonNull
    private RecipeInstruction createInstruction(final int stepNumber, @NonNull final String instruction) {
        return RecipeInstruction.builder()
            .stepNumber(stepNumber)
            .instruction(instruction)
            .build();
    }
}
