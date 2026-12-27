package net.fuzzyhome.home.services.mappers;

import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.openapitools.model.RecipeIngredientDto;
import org.openapitools.model.RecipeIngredientWriteRequest;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RecipeIngredientMapper {

    private final IngredientMapper ingredientMapper;

    @NonNull
    public RecipeIngredientDto mapRecipeIngredientToDto(@NonNull final RecipeIngredient recipeIngredient) {
        final var ingredientVariant = recipeIngredient.getIngredientVariant();
        return RecipeIngredientDto.builder()
            .amount(recipeIngredient.getAmount())
            .unit(UnitUtils.mapGenericUnitToDto(recipeIngredient.getUnit()))
            .customUnitId(Optional.ofNullable(recipeIngredient.getCustomUnit())
                .map(CustomUnit::getId)
                .orElse(null))
            .ingredientVariantId(Objects.requireNonNull(ingredientVariant.getId()))
            .ingredient(ingredientMapper.mapIngredientToDto(
                Objects.requireNonNull(ingredientVariant.getIngredient())
            ))
            .build();
    }

    @NonNull
    public RecipeIngredient mapWriteRequestToRecipeIngredient(
        @NonNull final RecipeIngredientWriteRequest recipeIngredientWriteRequest,
        @NonNull final Recipe recipe,
        final int sortOrder,
        @NonNull final IngredientVariant ingredientVariant,
        @Nullable final CustomUnit customUnit
    ) {
        return RecipeIngredient.builder()
            .recipe(recipe)
            .sortOrder(sortOrder)
            .amount(recipeIngredientWriteRequest.getAmount())
            .unit(UnitUtils.mapDtoToGenericUnit(recipeIngredientWriteRequest.getUnit()))
            .customUnit(customUnit)
            .ingredientVariant(ingredientVariant)
            .build();
    }
}
