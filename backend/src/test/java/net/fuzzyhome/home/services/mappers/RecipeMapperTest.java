package net.fuzzyhome.home.services.mappers;

import java.util.Set;
import java.util.UUID;
import net.fuzzyhome.home.database.entities.Label;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import org.instancio.Instancio;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.openapitools.model.RecipeIngredientDto;
import org.openapitools.model.RecipeInstructionDto;
import org.openapitools.model.RecipeWriteRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.field;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecipeMapperTest {

    @InjectMocks
    private RecipeMapper recipeMapper;

    @Mock
    private RecipeIngredientMapper recipeIngredientMapper;

    @Mock
    private RecipeInstructionMapper recipeInstructionMapper;

    @Test
    void maps_to_dto_simple_fields() {
        // given
        final var recipe = Instancio.of(Recipe.class)
            .ignore(field(Recipe::getLabels))
            .ignore(field(Recipe::getRecipeIngredients))
            .ignore(field(Recipe::getRecipeInstructions))
            .create();

        // when
        final var result = recipeMapper.mapRecipeToDto(recipe);

        // then
        assertThat(result.getId()).isEqualTo(recipe.getId());
        assertThat(result.getName()).isEqualTo(recipe.getName());
        assertThat(result.getPortions()).isEqualTo(recipe.getPortions());
        assertThat(result.getSourceUrl()).isEqualTo(recipe.getSourceUrl());
        assertThat(result.getFavorite()).isEqualTo(recipe.getFavorite());
        assertThat(result.getLabels()).isEmpty();
        assertThat(result.getRecipeIngredients()).isEmpty();
        assertThat(result.getRecipeInstructions()).isEmpty();
    }

    @Test
    void maps_to_dto_field_labels_sorted_ignoring_case() {
        // given
        final var recipe = Instancio.of(Recipe.class)
            .set(field(Recipe::getLabels), Set.of(
                new Label(UUID.randomUUID(), "Vegan"),
                new Label(UUID.randomUUID(), "breakfast"),
                new Label(UUID.randomUUID(), "Quick")
            ))
            .ignore(field(Recipe::getRecipeIngredients))
            .ignore(field(Recipe::getRecipeInstructions))
            .create();

        // when
        final var result = recipeMapper.mapRecipeToDto(recipe);

        // then
        assertThat(result.getLabels()).containsExactly("breakfast", "Quick", "Vegan");
    }

    @Test
    void maps_to_dto_field_recipeIngredients_in_order() {
        // given
        final var recipeIngredients = Instancio.ofList(RecipeIngredient.class)
            .size(2)
            .create();
        final var recipeIngredientDtos = Instancio.ofList(RecipeIngredientDto.class)
            .size(2)
            .create();
        final var recipe = Instancio.of(Recipe.class)
            .set(field(Recipe::getRecipeIngredients), recipeIngredients)
            .ignore(field(Recipe::getRecipeInstructions))
            .create();
        when(recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredients.get(0)))
            .thenReturn(recipeIngredientDtos.get(0));
        when(recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredients.get(1)))
            .thenReturn(recipeIngredientDtos.get(1));

        // when
        final var result = recipeMapper.mapRecipeToDto(recipe);

        // then
        assertThat(result.getRecipeIngredients()).containsExactlyElementsOf(recipeIngredientDtos);
    }

    @Test
    void maps_to_dto_field_recipeInstructions_in_order() {
        // given
        final var recipeInstructions = Instancio.ofList(RecipeInstruction.class)
            .size(2)
            .create();
        final var recipeInstructionDtos = Instancio.ofList(RecipeInstructionDto.class)
            .size(2)
            .create();
        final var recipe = Instancio.of(Recipe.class)
            .ignore(field(Recipe::getRecipeIngredients))
            .set(field(Recipe::getRecipeInstructions), recipeInstructions)
            .create();
        when(recipeInstructionMapper.mapRecipeInstructionToDto(recipeInstructions.get(0)))
            .thenReturn(recipeInstructionDtos.get(0));
        when(recipeInstructionMapper.mapRecipeInstructionToDto(recipeInstructions.get(1)))
            .thenReturn(recipeInstructionDtos.get(1));

        // when
        final var result = recipeMapper.mapRecipeToDto(recipe);

        // then
        assertThat(result.getRecipeInstructions()).containsExactlyElementsOf(recipeInstructionDtos);
    }

    @Test
    void maps_write_request_to_recipe_without_children() {
        // given
        final var recipeWriteRequest = Instancio.of(RecipeWriteRequest.class).create();

        // when
        final var result = recipeMapper.mapWriteRequestToRecipe(recipeWriteRequest);

        // then
        assertThat(result.getId()).isNull();
        assertThat(result.getLabels()).isEmpty();
        assertThat(result.getName()).isEqualTo(recipeWriteRequest.getName());
        assertThat(result.getPortions()).isEqualTo(recipeWriteRequest.getPortions());
        assertThat(result.getSourceUrl()).isEqualTo(recipeWriteRequest.getSourceUrl());
        assertThat(result.getFavorite()).isEqualTo(recipeWriteRequest.getFavorite());
        assertThat(result.getRecipeIngredients()).isEmpty();
        assertThat(result.getRecipeInstructions()).isEmpty();
    }

    @Test
    void updates_recipe_from_write_request() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var id = recipe.getId();
        final var recipeWriteRequest = Instancio.of(RecipeWriteRequest.class).create();

        // when
        final var result = recipeMapper.updateRecipeFromWriteRequest(recipe, recipeWriteRequest);

        // then
        assertThat(result).isSameAs(recipe);
        assertThat(result.getId()).isEqualTo(id);
        assertThat(result.getName()).isEqualTo(recipeWriteRequest.getName());
        assertThat(result.getPortions()).isEqualTo(recipeWriteRequest.getPortions());
        assertThat(result.getSourceUrl()).isEqualTo(recipeWriteRequest.getSourceUrl());
        assertThat(result.getFavorite()).isEqualTo(recipeWriteRequest.getFavorite());
    }
}
