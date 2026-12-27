package net.fuzzyhome.home.services.mappers;

import java.util.Objects;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.enums.GenericUnit;
import org.instancio.Instancio;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.openapitools.model.GenericUnitDto;
import org.openapitools.model.IngredientDto;
import org.openapitools.model.RecipeIngredientWriteRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.instancio.Select.field;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecipeIngredientMapperTest {

    @InjectMocks
    private RecipeIngredientMapper recipeIngredientMapper;

    @Mock
    private IngredientMapper ingredientMapper;

    @Test
    void maps_to_dto_with_generic_unit() {
        // given
        final var recipeIngredient = Instancio.of(RecipeIngredient.class)
            .set(field(RecipeIngredient::getUnit), GenericUnit.CUP)
            .set(field(RecipeIngredient::getCustomUnit), null)
            .create();
        final var ingredientVariant = recipeIngredient.getIngredientVariant();
        final var ingredientDto = Instancio.of(IngredientDto.class).create();
        when(ingredientMapper.mapIngredientToDto(Objects.requireNonNull(ingredientVariant.getIngredient())))
            .thenReturn(ingredientDto);

        // when
        final var result = recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredient);

        // then
        assertThat(result.getAmount()).isEqualTo(recipeIngredient.getAmount());
        assertThat(result.getUnit()).isEqualTo(GenericUnitDto.CUP);
        assertThat(result.getCustomUnitId()).isNull();
        assertThat(result.getIngredientVariantId()).isEqualTo(ingredientVariant.getId());
        assertThat(result.getIngredient()).isEqualTo(ingredientDto);
    }

    @Test
    void maps_to_dto_with_custom_unit() {
        // given
        final var customUnit = Instancio.of(CustomUnit.class).create();
        final var recipeIngredient = Instancio.of(RecipeIngredient.class)
            .set(field(RecipeIngredient::getUnit), null)
            .set(field(RecipeIngredient::getCustomUnit), customUnit)
            .create();

        // when
        final var result = recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredient);

        // then
        assertThat(result.getUnit()).isNull();
        assertThat(result.getCustomUnitId()).isNotNull()
            .isEqualTo(customUnit.getId());
    }

    @Test
    void maps_write_request_to_recipe_ingredient() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var customUnit = Instancio.of(CustomUnit.class).create();
        final var recipeIngredientWriteRequest = Instancio.of(RecipeIngredientWriteRequest.class)
            .set(field(RecipeIngredientWriteRequest::getUnit), GenericUnitDto.LITER)
            .create();

        // when
        final var result = recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            recipeIngredientWriteRequest,
            recipe,
            3,
            ingredientVariant,
            customUnit
        );

        // then
        assertThat(result.getId()).isNull();
        assertThat(result.getRecipe()).isSameAs(recipe);
        assertThat(result.getSortOrder()).isEqualTo(3);
        assertThat(result.getAmount()).isEqualTo(recipeIngredientWriteRequest.getAmount());
        assertThat(result.getUnit()).isEqualTo(GenericUnit.LITER);
        assertThat(result.getCustomUnit()).isSameAs(customUnit);
        assertThat(result.getIngredientVariant()).isSameAs(ingredientVariant);
    }
}
