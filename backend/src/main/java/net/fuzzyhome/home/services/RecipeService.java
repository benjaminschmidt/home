package net.fuzzyhome.home.services;

import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeWriteRequest;

public interface RecipeService {
    @NonNull
    List<RecipeDto> getAllRecipes(
        @NonNull final Integer page,
        @NonNull final Integer size,
        @Nullable final String search,
        @Nullable final String label
    );

    @NonNull
    RecipeDto createRecipe(@NonNull final RecipeWriteRequest recipeWriteRequest);

    @NonNull
    RecipeDto getRecipeById(@NonNull final UUID recipeId);

    @NonNull
    RecipeDto updateRecipe(@NonNull final UUID recipeId, @NonNull final RecipeWriteRequest recipeWriteRequest);

    void deleteRecipe(@NonNull final UUID recipeId);
}
