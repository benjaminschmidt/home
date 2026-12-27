package net.fuzzyhome.home.services.mappers;

import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import org.jspecify.annotations.NonNull;
import org.openapitools.model.RecipeInstructionDto;
import org.openapitools.model.RecipeInstructionWriteRequest;
import org.springframework.stereotype.Component;

@Component
public class RecipeInstructionMapper {

    @NonNull
    public RecipeInstructionDto mapRecipeInstructionToDto(@NonNull final RecipeInstruction recipeInstruction) {
        return RecipeInstructionDto.builder()
            .instruction(recipeInstruction.getInstruction())
            .build();
    }

    @NonNull
    public RecipeInstruction mapWriteRequestToRecipeInstruction(
        @NonNull final RecipeInstructionWriteRequest recipeInstructionWriteRequest,
        @NonNull final Recipe recipe,
        final int stepNumber
    ) {
        return RecipeInstruction.builder()
            .recipe(recipe)
            .stepNumber(stepNumber)
            .instruction(recipeInstructionWriteRequest.getInstruction())
            .build();
    }
}
