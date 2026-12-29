package net.fuzzyhome.home.services;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Label;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import net.fuzzyhome.home.database.repositories.CustomUnitRepository;
import net.fuzzyhome.home.database.repositories.IngredientVariantRepository;
import net.fuzzyhome.home.database.repositories.LabelRepository;
import net.fuzzyhome.home.database.repositories.RecipeRepository;
import net.fuzzyhome.home.services.errors.BadRequestException;
import net.fuzzyhome.home.services.errors.NotFoundException;
import net.fuzzyhome.home.services.mappers.RecipeIngredientMapper;
import net.fuzzyhome.home.services.mappers.RecipeInstructionMapper;
import net.fuzzyhome.home.services.mappers.RecipeMapper;
import org.instancio.Instancio;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.openapitools.model.GenericUnitDto;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeIngredientWriteRequest;
import org.openapitools.model.RecipeInstructionWriteRequest;
import org.openapitools.model.RecipeWriteRequest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchException;
import static org.instancio.Select.field;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecipeServiceImplTest {
    private static final Sort FAVORITES_FIRST = Sort.by(Sort.Order.desc("favorite"), Sort.Order.asc("name"));

    @InjectMocks
    private RecipeServiceImpl recipeServiceImpl;

    @Mock
    private CustomUnitRepository customUnitRepository;

    @Mock
    private IngredientVariantRepository ingredientVariantRepository;

    @Mock
    private LabelRepository labelRepository;

    @Mock
    private RecipeIngredientMapper recipeIngredientMapper;

    @Mock
    private RecipeInstructionMapper recipeInstructionMapper;

    @Mock
    private RecipeMapper recipeMapper;

    @Mock
    private RecipeRepository recipeRepository;

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  "})
    void retrieves_recipes_without_search_and_label(@Nullable final String blank) {
        // given
        final var recipes = Instancio.ofList(Recipe.class).size(2).create();
        final var recipeDtos = Instancio.ofList(RecipeDto.class).size(2).create();
        when(recipeRepository.findByNameContainingIgnoreCase("", PageRequest.of(1, 2, FAVORITES_FIRST)))
            .thenReturn(new PageImpl<>(recipes));
        when(recipeMapper.mapRecipeToDto(recipes.get(0))).thenReturn(recipeDtos.get(0));
        when(recipeMapper.mapRecipeToDto(recipes.get(1))).thenReturn(recipeDtos.get(1));

        // when
        final var result = recipeServiceImpl.getAllRecipes(1, 2, blank, blank);

        // then
        assertThat(result).containsExactlyElementsOf(recipeDtos);
    }

    @Test
    void retrieves_recipes_with_trimmed_search() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var recipeDto = Instancio.of(RecipeDto.class).create();
        when(recipeRepository.findByNameContainingIgnoreCase("cake", PageRequest.of(0, 10, FAVORITES_FIRST)))
            .thenReturn(new PageImpl<>(List.of(recipe)));
        when(recipeMapper.mapRecipeToDto(recipe)).thenReturn(recipeDto);

        // when
        final var result = recipeServiceImpl.getAllRecipes(0, 10, " cake ", null);

        // then
        assertThat(result).containsExactly(recipeDto);
    }

    @Test
    void retrieves_recipes_with_trimmed_search_and_label() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var recipeDto = Instancio.of(RecipeDto.class).create();
        when(recipeRepository.findByNameContainingIgnoreCaseAndLabelsNameIgnoreCase(
            "cake", "Quick", PageRequest.of(0, 10, FAVORITES_FIRST)
        )).thenReturn(new PageImpl<>(List.of(recipe)));
        when(recipeMapper.mapRecipeToDto(recipe)).thenReturn(recipeDto);

        // when
        final var result = recipeServiceImpl.getAllRecipes(0, 10, " cake ", " Quick ");

        // then
        assertThat(result).containsExactly(recipeDto);
    }

    @Test
    void update_replaces_labels_and_deletes_unused_ones() {
        // given
        final var recipeId = UUID.randomUUID();
        final var recipe = createRecipe(new ArrayList<>(), new ArrayList<>());
        final var existingLabel = Instancio.of(Label.class).create();
        final var newLabel = Instancio.of(Label.class).create();
        final var request = createRecipeRequest(List.of(), List.of());
        request.setLabels(List.of(" existing ", " New "));
        when(recipeRepository.findById(recipeId)).thenReturn(Optional.of(recipe));
        when(recipeMapper.updateRecipeFromWriteRequest(recipe, request)).thenReturn(recipe);
        when(labelRepository.findByNameIgnoreCase("existing")).thenReturn(Optional.of(existingLabel));
        when(labelRepository.findByNameIgnoreCase("New")).thenReturn(Optional.empty());
        when(labelRepository.save(argThat(label -> label.getName().equals("New")))).thenReturn(newLabel);
        when(recipeRepository.save(recipe)).thenReturn(recipe);

        // when
        recipeServiceImpl.updateRecipe(recipeId, request);

        // then
        assertThat(recipe.getLabels()).containsExactlyInAnyOrder(existingLabel, newLabel);
        verify(labelRepository).deleteUnused();
    }

    @Test
    void create_rejects_blank_label() {
        // given
        final var request = createRecipeRequest(List.of(), List.of());
        request.setLabels(List.of("  "));
        when(recipeMapper.mapWriteRequestToRecipe(request))
            .thenReturn(createRecipe(new ArrayList<>(), new ArrayList<>()));

        // when
        final var exception = catchException(() -> recipeServiceImpl.createRecipe(request));

        // then
        assertThat(exception).isInstanceOf(BadRequestException.class)
            .hasMessageContaining("must not be blank");
        verify(recipeRepository, never()).save(any());
    }

    @Test
    void creates_recipe_with_numbered_ingredients_and_instructions() {
        // given
        final var recipe = createRecipe(new ArrayList<>(), new ArrayList<>());
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var customUnit = createCustomUnit(ingredientVariant);
        final var genericUnitRequest = createIngredientRequest(ingredientVariant, GenericUnitDto.GRAM, null);
        final var customUnitRequest = createIngredientRequest(ingredientVariant, null, customUnit.getId());
        final var instructionRequests = Instancio.ofList(RecipeInstructionWriteRequest.class).size(2).create();
        final var request = createRecipeRequest(List.of(genericUnitRequest, customUnitRequest), instructionRequests);
        final var ingredients = Instancio.ofList(RecipeIngredient.class).size(2).create();
        final var instructions = Instancio.ofList(RecipeInstruction.class).size(2).create();
        final var recipeDto = Instancio.of(RecipeDto.class).create();

        when(recipeMapper.mapWriteRequestToRecipe(request)).thenReturn(recipe);
        when(ingredientVariantRepository.findAllById(any())).thenReturn(List.of(ingredientVariant));
        when(customUnitRepository.findAllById(any())).thenReturn(List.of(customUnit));
        when(recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            genericUnitRequest, recipe, 1, ingredientVariant, null, null
        )).thenReturn(ingredients.get(0));
        when(recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            customUnitRequest, recipe, 2, ingredientVariant, customUnit, null
        )).thenReturn(ingredients.get(1));
        when(recipeInstructionMapper.mapWriteRequestToRecipeInstruction(instructionRequests.get(0), recipe, 1))
            .thenReturn(instructions.get(0));
        when(recipeInstructionMapper.mapWriteRequestToRecipeInstruction(instructionRequests.get(1), recipe, 2))
            .thenReturn(instructions.get(1));
        when(recipeRepository.save(recipe)).thenReturn(recipe);
        when(recipeMapper.mapRecipeToDto(recipe)).thenReturn(recipeDto);

        // when
        final var result = recipeServiceImpl.createRecipe(request);

        // then
        verify(recipeRepository).save(recipe);
        assertThat(result).isEqualTo(recipeDto);
        assertThat(recipe.getRecipeIngredients()).containsExactlyElementsOf(ingredients);
        assertThat(recipe.getRecipeInstructions()).containsExactlyElementsOf(instructions);
    }

    @Test
    void create_rejects_unknown_ingredient_variant() {
        // given
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        when(ingredientVariantRepository.findAllById(any())).thenReturn(List.of());

        // when / then
        assertCreateRejected(
            createIngredientRequest(ingredientVariant, GenericUnitDto.GRAM, null),
            "Ingredient variant not found for id: " + ingredientVariant.getId()
        );
    }

    @Test
    void create_rejects_ingredient_with_generic_and_custom_unit() {
        assertCreateRejected(
            createIngredientRequest(
                Instancio.of(IngredientVariant.class).create(),
                GenericUnitDto.GRAM,
                UUID.randomUUID()
            ),
            "either a unit or a custom unit"
        );
    }

    @Test
    void create_rejects_ingredient_without_unit() {
        assertCreateRejected(
            createIngredientRequest(Instancio.of(IngredientVariant.class).create(), null, null),
            "either a unit or a custom unit"
        );
    }

    @ParameterizedTest
    @ValueSource(doubles = {Double.POSITIVE_INFINITY, Double.NaN})
    void create_rejects_non_finite_amount(final double amount) {
        // given
        final var ingredientRequest =
            createIngredientRequest(Instancio.of(IngredientVariant.class).create(), GenericUnitDto.GRAM, null);
        ingredientRequest.setAmount(amount);

        // when / then
        assertCreateRejected(ingredientRequest, "must be finite");
    }

    @Test
    void create_rejects_unknown_custom_unit() {
        // given
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var customUnitId = UUID.randomUUID();
        when(ingredientVariantRepository.findAllById(any())).thenReturn(List.of(ingredientVariant));
        when(customUnitRepository.findAllById(any())).thenReturn(List.of());

        // when / then
        assertCreateRejected(
            createIngredientRequest(ingredientVariant, null, customUnitId),
            "Custom unit " + customUnitId + " not found"
        );
    }

    @Test
    void create_rejects_custom_unit_of_other_ingredient() {
        // given
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var customUnit = createCustomUnit(Instancio.of(IngredientVariant.class).create());
        when(ingredientVariantRepository.findAllById(any())).thenReturn(List.of(ingredientVariant));
        when(customUnitRepository.findAllById(any())).thenReturn(List.of(customUnit));

        // when / then
        assertCreateRejected(
            createIngredientRequest(ingredientVariant, null, customUnit.getId()),
            "Custom unit " + customUnit.getId() + " not found"
        );
    }

    @Test
    void create_rejects_unknown_sub_recipe() {
        // given
        final var subRecipeId = UUID.randomUUID();
        when(recipeRepository.findAllById(any())).thenReturn(List.of());

        // when / then
        assertCreateRejected(
            createSubRecipeRequest(subRecipeId),
            "Sub-recipe not found for id: " + subRecipeId
        );
    }

    @Test
    void create_rejects_sub_recipe_with_unit() {
        // given
        final var ingredientRequest = createSubRecipeRequest(UUID.randomUUID());
        ingredientRequest.setUnit(GenericUnitDto.GRAM);

        // when / then
        assertCreateRejected(ingredientRequest, "must not have a unit");
    }

    @Test
    void create_rejects_ingredient_variant_with_sub_recipe() {
        // given
        final var ingredientRequest = createSubRecipeRequest(UUID.randomUUID());
        ingredientRequest.setIngredientVariantId(UUID.randomUUID());

        // when / then
        assertCreateRejected(ingredientRequest, "either an ingredient variant or a sub-recipe");
    }

    @Test
    void create_rejects_neither_ingredient_variant_nor_sub_recipe() {
        assertCreateRejected(
            RecipeIngredientWriteRequest.builder().amount(1.0).build(),
            "either an ingredient variant or a sub-recipe"
        );
    }

    @Test
    void create_rejects_blank_group_name() {
        assertCreateRejected(createGroupedRequests("  "), "must not be blank");
    }

    @Test
    void create_rejects_ungrouped_ingredient_after_group() {
        assertCreateRejected(createGroupedRequests(null, "Dough", null), "without a group must come first");
    }

    @Test
    void create_rejects_interrupted_group() {
        assertCreateRejected(createGroupedRequests("Dough", "Icing", " Dough "), "must be consecutive: Dough");
    }

    @Test
    void retrieves_recipe_by_id() {
        // given
        final var recipeId = UUID.randomUUID();
        final var recipe = Instancio.of(Recipe.class).create();
        final var recipeDto = Instancio.of(RecipeDto.class).create();
        when(recipeRepository.findById(recipeId)).thenReturn(Optional.of(recipe));
        when(recipeMapper.mapRecipeToDto(recipe)).thenReturn(recipeDto);

        // when
        final var result = recipeServiceImpl.getRecipeById(recipeId);

        // then
        assertThat(result).isEqualTo(recipeDto);
    }

    @Test
    void retrieving_unknown_recipe_throws_not_found() {
        // given
        final var recipeId = UUID.randomUUID();
        when(recipeRepository.findById(recipeId)).thenReturn(Optional.empty());

        // when
        final var exception = catchException(() -> recipeServiceImpl.getRecipeById(recipeId));

        // then
        assertThat(exception).isInstanceOf(NotFoundException.class)
            .hasMessageContaining(recipeId.toString());
    }

    @Test
    void update_replaces_ingredients_and_instructions() {
        // given
        final var recipeId = UUID.randomUUID();
        final var recipe = createRecipe(
            Instancio.ofList(RecipeIngredient.class).size(3).create(),
            Instancio.ofList(RecipeInstruction.class).size(3).create()
        );
        final var oldIngredientList = recipe.getRecipeIngredients();
        final var oldInstructionList = recipe.getRecipeInstructions();
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var ingredientRequest = createIngredientRequest(ingredientVariant, GenericUnitDto.GRAM, null);
        final var instructionRequest = Instancio.of(RecipeInstructionWriteRequest.class).create();
        final var request = createRecipeRequest(List.of(ingredientRequest), List.of(instructionRequest));
        final var newIngredient = Instancio.of(RecipeIngredient.class).create();
        final var newInstruction = Instancio.of(RecipeInstruction.class).create();
        final var recipeDto = Instancio.of(RecipeDto.class).create();

        when(recipeRepository.findById(recipeId)).thenReturn(Optional.of(recipe));
        when(recipeMapper.updateRecipeFromWriteRequest(recipe, request)).thenReturn(recipe);
        when(ingredientVariantRepository.findAllById(any())).thenReturn(List.of(ingredientVariant));
        when(recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            ingredientRequest, recipe, 1, ingredientVariant, null, null
        )).thenReturn(newIngredient);
        when(recipeInstructionMapper.mapWriteRequestToRecipeInstruction(instructionRequest, recipe, 1))
            .thenReturn(newInstruction);
        when(recipeRepository.save(recipe)).thenReturn(recipe);
        when(recipeMapper.mapRecipeToDto(recipe)).thenReturn(recipeDto);

        // when
        final var result = recipeServiceImpl.updateRecipe(recipeId, request);

        // then
        assertThat(result).isEqualTo(recipeDto);
        // Hibernate only removes orphans if the list instances stay the same.
        assertThat(recipe.getRecipeIngredients()).isSameAs(oldIngredientList)
            .containsExactly(newIngredient);
        assertThat(recipe.getRecipeInstructions()).isSameAs(oldInstructionList)
            .containsExactly(newInstruction);
    }

    @Test
    void updating_unknown_recipe_throws_not_found() {
        // given
        final var recipeId = UUID.randomUUID();
        final var request = createRecipeRequest(List.of(), List.of());
        when(recipeRepository.findById(recipeId)).thenReturn(Optional.empty());

        // when
        final var exception = catchException(() -> recipeServiceImpl.updateRecipe(recipeId, request));

        // then
        assertThat(exception).isInstanceOf(NotFoundException.class)
            .hasMessageContaining(recipeId.toString());
        verify(recipeRepository, never()).save(any());
    }

    @Test
    void deletes_recipe() {
        // given
        final var recipeId = UUID.randomUUID();

        // when
        recipeServiceImpl.deleteRecipe(recipeId);

        // then
        verify(recipeRepository).deleteById(recipeId);
        verify(labelRepository).deleteUnused();
    }

    @Test
    void delete_rejects_recipe_used_in_other_recipes() {
        // given
        final var recipeId = UUID.randomUUID();
        final var usages = Stream.of("Burritos", "Tacos")
            .map(name -> Instancio.of(Recipe.class).set(field(Recipe::getName), name).create())
            .toList();
        when(recipeRepository.findDistinctByRecipeIngredientsSubRecipeIdOrderByName(recipeId)).thenReturn(usages);

        // when
        final var exception = catchException(() -> recipeServiceImpl.deleteRecipe(recipeId));

        // then
        assertThat(exception).isInstanceOf(BadRequestException.class)
            .hasMessageContaining("Burritos, Tacos");
        verify(recipeRepository, never()).deleteById(any());
    }

    private void assertCreateRejected(
        @NonNull final RecipeIngredientWriteRequest ingredientRequest,
        @NonNull final String message
    ) {
        assertCreateRejected(List.of(ingredientRequest), message);
    }

    private void assertCreateRejected(
        @NonNull final List<RecipeIngredientWriteRequest> ingredientRequests,
        @NonNull final String message
    ) {
        final var request = createRecipeRequest(ingredientRequests, List.of());
        when(recipeMapper.mapWriteRequestToRecipe(request))
            .thenReturn(createRecipe(new ArrayList<>(), new ArrayList<>()));

        final var exception = catchException(() -> recipeServiceImpl.createRecipe(request));

        assertThat(exception).isInstanceOf(BadRequestException.class)
            .hasMessageContaining(message);
        verify(recipeRepository, never()).save(any());
    }

    @NonNull
    private Recipe createRecipe(
        @NonNull final List<RecipeIngredient> recipeIngredients,
        @NonNull final List<RecipeInstruction> recipeInstructions
    ) {
        return Instancio.of(Recipe.class)
            .set(field(Recipe::getLabels), new HashSet<>())
            .set(field(Recipe::getRecipeIngredients), recipeIngredients)
            .set(field(Recipe::getRecipeInstructions), recipeInstructions)
            .create();
    }

    @NonNull
    private CustomUnit createCustomUnit(@NonNull final IngredientVariant ingredientVariant) {
        return Instancio.of(CustomUnit.class)
            .set(field(CustomUnit::getIngredient), ingredientVariant.getIngredient())
            .create();
    }

    @NonNull
    private RecipeIngredientWriteRequest createIngredientRequest(
        @NonNull final IngredientVariant ingredientVariant,
        @Nullable final GenericUnitDto unit,
        @Nullable final UUID customUnitId
    ) {
        return Instancio.of(RecipeIngredientWriteRequest.class)
            .set(field(RecipeIngredientWriteRequest::getIngredientVariantId), ingredientVariant.getId())
            .set(field(RecipeIngredientWriteRequest::getUnit), unit)
            .set(field(RecipeIngredientWriteRequest::getCustomUnitId), customUnitId)
            .set(field(RecipeIngredientWriteRequest::getSubRecipeId), null)
            .create();
    }

    @NonNull
    private List<RecipeIngredientWriteRequest> createGroupedRequests(@Nullable final String... groupNames) {
        return Stream.of(groupNames)
            .map(groupName -> {
                final var request = createSubRecipeRequest(UUID.randomUUID());
                request.setGroupName(groupName);
                return request;
            })
            .toList();
    }

    @NonNull
    private RecipeIngredientWriteRequest createSubRecipeRequest(@NonNull final UUID subRecipeId) {
        return RecipeIngredientWriteRequest.builder().amount(1.0).subRecipeId(subRecipeId).build();
    }

    @NonNull
    private RecipeWriteRequest createRecipeRequest(
        @NonNull final List<RecipeIngredientWriteRequest> recipeIngredients,
        @NonNull final List<RecipeInstructionWriteRequest> recipeInstructions
    ) {
        return Instancio.of(RecipeWriteRequest.class)
            .set(field(RecipeWriteRequest::getLabels), List.of())
            .set(field(RecipeWriteRequest::getRecipeIngredients), recipeIngredients)
            .set(field(RecipeWriteRequest::getRecipeInstructions), recipeInstructions)
            .create();
    }
}
