package net.fuzzyhome.home.rest;

import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.services.RecipeService;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.openapitools.api.RecipesApi;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeWriteRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class RecipesApiImpl implements RecipesApi {

    private final RecipeService recipeService;

    @NonNull
    @Override
    public ResponseEntity<@NonNull List<RecipeDto>> listRecipes(
        @NonNull final Integer page,
        @NonNull final Integer size,
        @Nullable final String search,
        @Nullable final String label
    ) {
        return ResponseEntity.status(HttpStatus.OK)
            .body(recipeService.getAllRecipes(page, size, search, label));
    }

    @NonNull
    @Override
    public ResponseEntity<@NonNull RecipeDto> createRecipe(@NonNull final RecipeWriteRequest recipeWriteRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(recipeService.createRecipe(recipeWriteRequest));
    }

    @NonNull
    @Override
    public ResponseEntity<@NonNull RecipeDto> getRecipe(@NonNull final UUID recipeId) {
        return ResponseEntity.status(HttpStatus.OK)
            .body(recipeService.getRecipeById(recipeId));
    }

    @NonNull
    @Override
    public ResponseEntity<@NonNull RecipeDto> updateRecipe(
        @NonNull final UUID recipeId,
        @NonNull final RecipeWriteRequest recipeWriteRequest
    ) {
        return ResponseEntity.status(HttpStatus.OK)
            .body(recipeService.updateRecipe(recipeId, recipeWriteRequest));
    }

    @NonNull
    @Override
    public ResponseEntity<@NonNull Void> deleteRecipe(@NonNull final UUID recipeId) {
        recipeService.deleteRecipe(recipeId);
        return ResponseEntity.status(HttpStatus.NO_CONTENT)
            .build();
    }
}
