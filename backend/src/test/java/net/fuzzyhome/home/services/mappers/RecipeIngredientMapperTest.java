package net.fuzzyhome.home.services.mappers;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.enums.GenericUnit;
import org.instancio.Instancio;
import org.jspecify.annotations.NonNull;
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
            .set(field(RecipeIngredient::getSubRecipe), null)
            .create();
        final var ingredientVariant = recipeIngredient.getIngredientVariant();
        final var ingredientDto = Instancio.of(IngredientDto.class).create();
        when(ingredientMapper.mapIngredientToDto(Objects.requireNonNull(ingredientVariant.getIngredient())))
            .thenReturn(ingredientDto);

        // when
        final var result = recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredient);

        // then
        assertThat(result.getGroupName()).isEqualTo(recipeIngredient.getGroupName());
        assertThat(result.getAmount()).isEqualTo(recipeIngredient.getAmount());
        assertThat(result.getUnit()).isEqualTo(GenericUnitDto.CUP);
        assertThat(result.getCustomUnitId()).isNull();
        assertThat(result.getIngredientVariantId()).isEqualTo(ingredientVariant.getId());
        assertThat(result.getIngredient()).isEqualTo(ingredientDto);
        assertThat(result.getSubRecipe()).isNull();
    }

    @Test
    void maps_to_dto_with_custom_unit() {
        // given
        final var customUnit = Instancio.of(CustomUnit.class).create();
        final var recipeIngredient = Instancio.of(RecipeIngredient.class)
            .set(field(RecipeIngredient::getUnit), null)
            .set(field(RecipeIngredient::getCustomUnit), customUnit)
            .set(field(RecipeIngredient::getSubRecipe), null)
            .create();

        // when
        final var result = recipeIngredientMapper.mapRecipeIngredientToDto(recipeIngredient);

        // then
        assertThat(result.getUnit()).isNull();
        assertThat(result.getCustomUnitId()).isNotNull()
            .isEqualTo(customUnit.getId());
    }

    @Test
    void maps_nested_sub_recipes_to_dto() {
        // given
        final var stock = createSubRecipe("Stock", List.of());
        final var sauce = createSubRecipe("Sauce", List.of(createSubRecipeLine(0.5, stock)));

        // when
        final var result = recipeIngredientMapper.mapRecipeIngredientToDto(createSubRecipeLine(2.0, sauce));

        // then
        assertThat(result.getAmount()).isEqualTo(2.0);
        assertThat(result.getUnit()).isNull();
        assertThat(result.getCustomUnitId()).isNull();
        assertThat(result.getIngredientVariantId()).isNull();
        assertThat(result.getIngredient()).isNull();
        final var sauceDto = Objects.requireNonNull(result.getSubRecipe());
        assertThat(sauceDto.getId()).isEqualTo(sauce.getId());
        assertThat(sauceDto.getName()).isEqualTo("Sauce");
        assertThat(sauceDto.getPortions()).isEqualTo(sauce.getPortions());
        assertThat(sauceDto.getRecipeIngredients()).singleElement().satisfies(line -> {
            assertThat(line.getAmount()).isEqualTo(0.5);
            assertThat(Objects.requireNonNull(line.getSubRecipe()).getName()).isEqualTo("Stock");
        });
    }

    @Test
    void maps_write_request_to_recipe_ingredient() {
        // given
        final var recipe = Instancio.of(Recipe.class).create();
        final var ingredientVariant = Instancio.of(IngredientVariant.class).create();
        final var customUnit = Instancio.of(CustomUnit.class).create();
        final var recipeIngredientWriteRequest = Instancio.of(RecipeIngredientWriteRequest.class)
            .set(field(RecipeIngredientWriteRequest::getUnit), GenericUnitDto.LITER)
            .set(field(RecipeIngredientWriteRequest::getGroupName), " Icing ")
            .create();

        // when
        final var result = recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            recipeIngredientWriteRequest,
            recipe,
            3,
            ingredientVariant,
            customUnit,
            null
        );

        // then
        assertThat(result.getId()).isNull();
        assertThat(result.getRecipe()).isSameAs(recipe);
        assertThat(result.getSortOrder()).isEqualTo(3);
        assertThat(result.getGroupName()).isEqualTo("Icing");
        assertThat(result.getAmount()).isEqualTo(recipeIngredientWriteRequest.getAmount());
        assertThat(result.getUnit()).isEqualTo(GenericUnit.LITER);
        assertThat(result.getCustomUnit()).isSameAs(customUnit);
        assertThat(result.getIngredientVariant()).isSameAs(ingredientVariant);
        assertThat(result.getSubRecipe()).isNull();
    }

    @Test
    void maps_write_request_to_sub_recipe() {
        // given
        final var subRecipe = createSubRecipe("Sauce", List.of());
        final var request = RecipeIngredientWriteRequest.builder().amount(2.5).subRecipeId(subRecipe.getId()).build();

        // when
        final var result = recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
            request,
            Instancio.of(Recipe.class).create(),
            1,
            null,
            null,
            subRecipe
        );

        // then
        assertThat(result.getGroupName()).isNull();
        assertThat(result.getAmount()).isEqualTo(2.5);
        assertThat(result.getUnit()).isNull();
        assertThat(result.getIngredientVariant()).isNull();
        assertThat(result.getSubRecipe()).isSameAs(subRecipe);
    }

    @NonNull
    private Recipe createSubRecipe(@NonNull final String name, @NonNull final List<RecipeIngredient> lines) {
        return Recipe.builder()
            .id(UUID.randomUUID())
            .name(name)
            .portions(4)
            .favorite(false)
            .recipeIngredients(lines)
            .build();
    }

    @NonNull
    private RecipeIngredient createSubRecipeLine(final double amount, @NonNull final Recipe subRecipe) {
        return RecipeIngredient.builder().sortOrder(1).amount(amount).subRecipe(subRecipe).build();
    }
}
