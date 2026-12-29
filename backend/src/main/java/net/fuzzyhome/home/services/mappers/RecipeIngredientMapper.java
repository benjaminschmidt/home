package net.fuzzyhome.home.services.mappers;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import org.apache.commons.lang3.StringUtils;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.openapitools.model.RecipeIngredientDto;
import org.openapitools.model.RecipeIngredientWriteRequest;
import org.openapitools.model.SubRecipeDto;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RecipeIngredientMapper {

    private final IngredientMapper ingredientMapper;

    @NonNull
    public RecipeIngredientDto mapRecipeIngredientToDto(@NonNull final RecipeIngredient recipeIngredient) {
        final var ingredientVariant = Optional.ofNullable(recipeIngredient.getIngredientVariant());
        return RecipeIngredientDto.builder()
            .groupName(recipeIngredient.getGroupName())
            .amount(recipeIngredient.getAmount())
            .unit(UnitUtils.mapGenericUnitToDto(recipeIngredient.getUnit()))
            .customUnitId(Optional.ofNullable(recipeIngredient.getCustomUnit())
                .map(CustomUnit::getId)
                .orElse(null))
            .ingredientVariantId(ingredientVariant.map(IngredientVariant::getId).orElse(null))
            .ingredient(ingredientVariant.map(IngredientVariant::getIngredient)
                .map(ingredientMapper::mapIngredientToDto)
                .orElse(null))
            .subRecipe(Optional.ofNullable(recipeIngredient.getSubRecipe())
                .map(this::mapSubRecipeToDto)
                .orElse(null))
            .build();
    }

    @NonNull
    private SubRecipeDto mapSubRecipeToDto(@NonNull final Recipe subRecipe) {
        return SubRecipeDto.builder()
            .id(Objects.requireNonNull(subRecipe.getId()))
            .name(subRecipe.getName())
            .portions(subRecipe.getPortions())
            .recipeIngredients(Optional.ofNullable(subRecipe.getRecipeIngredients())
                .orElse(List.of())
                .stream()
                .map(this::mapRecipeIngredientToDto)
                .toList())
            .build();
    }

    @NonNull
    public RecipeIngredient mapWriteRequestToRecipeIngredient(
        @NonNull final RecipeIngredientWriteRequest recipeIngredientWriteRequest,
        @NonNull final Recipe recipe,
        final int sortOrder,
        @Nullable final IngredientVariant ingredientVariant,
        @Nullable final CustomUnit customUnit,
        @Nullable final Recipe subRecipe
    ) {
        return RecipeIngredient.builder()
            .recipe(recipe)
            .sortOrder(sortOrder)
            .groupName(StringUtils.trimToNull(recipeIngredientWriteRequest.getGroupName()))
            .amount(recipeIngredientWriteRequest.getAmount())
            .unit(UnitUtils.mapDtoToGenericUnit(recipeIngredientWriteRequest.getUnit()))
            .customUnit(customUnit)
            .ingredientVariant(ingredientVariant)
            .subRecipe(subRecipe)
            .build();
    }
}
