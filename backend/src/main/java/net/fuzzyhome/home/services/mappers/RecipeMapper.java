package net.fuzzyhome.home.services.mappers;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.database.entities.Recipe;
import org.jspecify.annotations.NonNull;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeWriteRequest;
import org.springframework.stereotype.Component;

/**
 * Maps recipes. When mapping from write requests, the ingredients and instructions are left to the service,
 * because they refer to other entities.
 */
@Component
@RequiredArgsConstructor
public class RecipeMapper {

    private final RecipeIngredientMapper recipeIngredientMapper;
    private final RecipeInstructionMapper recipeInstructionMapper;

    @NonNull
    public RecipeDto mapRecipeToDto(@NonNull final Recipe recipe) {
        return RecipeDto.builder()
            .id(Objects.requireNonNull(recipe.getId()))
            .name(recipe.getName())
            .portions(recipe.getPortions())
            .favorite(recipe.getFavorite())
            .recipeIngredients(Optional.ofNullable(recipe.getRecipeIngredients())
                .orElse(List.of())
                .stream()
                .map(recipeIngredientMapper::mapRecipeIngredientToDto)
                .toList())
            .recipeInstructions(Optional.ofNullable(recipe.getRecipeInstructions())
                .orElse(List.of())
                .stream()
                .map(recipeInstructionMapper::mapRecipeInstructionToDto)
                .toList())
            .build();
    }

    @NonNull
    public Recipe mapWriteRequestToRecipe(@NonNull final RecipeWriteRequest recipeWriteRequest) {
        return Recipe.builder()
            .name(recipeWriteRequest.getName())
            .portions(recipeWriteRequest.getPortions())
            .favorite(recipeWriteRequest.getFavorite())
            .recipeIngredients(new ArrayList<>())
            .recipeInstructions(new ArrayList<>())
            .build();
    }

    @NonNull
    public Recipe updateRecipeFromWriteRequest(
        @NonNull final Recipe recipe,
        @NonNull final RecipeWriteRequest recipeWriteRequest
    ) {
        recipe.setName(recipeWriteRequest.getName());
        recipe.setPortions(recipeWriteRequest.getPortions());
        recipe.setFavorite(recipeWriteRequest.getFavorite());
        return recipe;
    }
}
