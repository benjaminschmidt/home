package net.fuzzyhome.home.services.mappers;

import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import org.instancio.Instancio;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.openapitools.model.RecipeInstructionWriteRequest;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(MockitoExtension.class)
class RecipeInstructionMapperTest {

    @InjectMocks
    private RecipeInstructionMapper recipeInstructionMapper;

    @Test
    void maps_to_dto_field_instruction() {
        // given
        final var recipeInstruction = Instancio.of(RecipeInstruction.class).create();

        // when
        final var result = recipeInstructionMapper.mapRecipeInstructionToDto(recipeInstruction);

        // then
        assertThat(result.getInstruction()).isEqualTo(recipeInstruction.getInstruction());
    }

    @Test
    void maps_write_request_to_recipe_instruction() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var recipeInstructionWriteRequest = Instancio.of(RecipeInstructionWriteRequest.class).create();

        // when
        final var result = recipeInstructionMapper.mapWriteRequestToRecipeInstruction(
            recipeInstructionWriteRequest,
            recipe,
            2
        );

        // then
        assertThat(result.getId()).isNull();
        assertThat(result.getRecipe()).isSameAs(recipe);
        assertThat(result.getStepNumber()).isEqualTo(2);
        assertThat(result.getInstruction()).isEqualTo(recipeInstructionWriteRequest.getInstruction());
    }
}
