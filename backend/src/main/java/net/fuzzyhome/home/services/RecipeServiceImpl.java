package net.fuzzyhome.home.services;

import jakarta.transaction.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import net.fuzzyhome.home.database.repositories.CustomUnitRepository;
import net.fuzzyhome.home.database.repositories.IngredientVariantRepository;
import net.fuzzyhome.home.database.repositories.RecipeRepository;
import net.fuzzyhome.home.services.errors.BadRequestException;
import net.fuzzyhome.home.services.errors.NotFoundException;
import net.fuzzyhome.home.services.mappers.RecipeIngredientMapper;
import net.fuzzyhome.home.services.mappers.RecipeInstructionMapper;
import net.fuzzyhome.home.services.mappers.RecipeMapper;
import org.apache.commons.lang3.StringUtils;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeIngredientWriteRequest;
import org.openapitools.model.RecipeInstructionWriteRequest;
import org.openapitools.model.RecipeWriteRequest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

@RequiredArgsConstructor
@Service
@Transactional
public class RecipeServiceImpl implements RecipeService {

    private final CustomUnitRepository customUnitRepository;
    private final IngredientVariantRepository ingredientVariantRepository;
    private final RecipeIngredientMapper recipeIngredientMapper;
    private final RecipeInstructionMapper recipeInstructionMapper;
    private final RecipeMapper recipeMapper;
    private final RecipeRepository recipeRepository;

    @NonNull
    @Override
    public List<RecipeDto> getAllRecipes(
        @NonNull final Integer page,
        @NonNull final Integer size,
        @Nullable final String search
    ) {
        final var sort = Sort.by(Sort.Order.desc("favorite"), Sort.Order.asc("name"));
        final var pageRequest = PageRequest.of(page, size, sort);
        return Optional.ofNullable(StringUtils.trimToNull(search))
            .map(s -> recipeRepository.findByNameContainingIgnoreCase(s, pageRequest))
            .orElseGet(() -> recipeRepository.findAll(pageRequest))
            .stream()
            .map(recipeMapper::mapRecipeToDto)
            .toList();
    }

    @NonNull
    @Override
    public RecipeDto createRecipe(@NonNull final RecipeWriteRequest recipeWriteRequest) {
        final var recipe = recipeMapper.mapWriteRequestToRecipe(recipeWriteRequest);
        replaceIngredients(recipe, recipeWriteRequest.getRecipeIngredients());
        replaceInstructions(recipe, recipeWriteRequest.getRecipeInstructions());
        return recipeMapper.mapRecipeToDto(recipeRepository.save(recipe));
    }

    @NonNull
    @Override
    public RecipeDto getRecipeById(@NonNull final UUID recipeId) {
        return recipeMapper.mapRecipeToDto(findRecipe(recipeId));
    }

    @NonNull
    @Override
    public RecipeDto updateRecipe(
        @NonNull final UUID recipeId,
        @NonNull final RecipeWriteRequest recipeWriteRequest
    ) {
        final var recipe = recipeMapper.updateRecipeFromWriteRequest(findRecipe(recipeId), recipeWriteRequest);
        replaceIngredients(recipe, recipeWriteRequest.getRecipeIngredients());
        replaceInstructions(recipe, recipeWriteRequest.getRecipeInstructions());
        return recipeMapper.mapRecipeToDto(recipeRepository.save(recipe));
    }

    @Override
    public void deleteRecipe(@NonNull final UUID recipeId) {
        recipeRepository.deleteById(recipeId);
    }

    @NonNull
    private Recipe findRecipe(@NonNull final UUID recipeId) {
        return recipeRepository.findById(recipeId)
            .orElseThrow(() -> new NotFoundException(String.format("Recipe not found for id: %s", recipeId)));
    }

    private void replaceIngredients(
        @NonNull final Recipe recipe,
        @NonNull final List<RecipeIngredientWriteRequest> requests
    ) {
        final var ingredientVariants = findIngredientVariants(requests);
        final var customUnits = findCustomUnits(requests);

        final var newIngredients = new ArrayList<RecipeIngredient>();
        for (final var request : requests) {
            validateAmountAndUnit(request);
            final var ingredientVariant = Optional.ofNullable(ingredientVariants.get(request.getIngredientVariantId()))
                .orElseThrow(() -> new BadRequestException(
                    String.format("Ingredient variant not found for id: %s", request.getIngredientVariantId())
                ));
            newIngredients.add(recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
                request,
                recipe,
                newIngredients.size() + 1,
                ingredientVariant,
                resolveCustomUnit(request.getCustomUnitId(), customUnits, ingredientVariant)
            ));
        }

        final var ingredients = Objects.requireNonNull(recipe.getRecipeIngredients());
        ingredients.clear();
        ingredients.addAll(newIngredients);
    }

    private void replaceInstructions(
        @NonNull final Recipe recipe,
        @NonNull final List<RecipeInstructionWriteRequest> requests
    ) {
        final var newInstructions = new ArrayList<RecipeInstruction>();
        for (final var request : requests) {
            newInstructions.add(recipeInstructionMapper.mapWriteRequestToRecipeInstruction(
                request,
                recipe,
                newInstructions.size() + 1
            ));
        }

        final var instructions = Objects.requireNonNull(recipe.getRecipeInstructions());
        instructions.clear();
        instructions.addAll(newInstructions);
    }

    @NonNull
    private Map<UUID, IngredientVariant> findIngredientVariants(
        @NonNull final List<RecipeIngredientWriteRequest> requests
    ) {
        final var ids = requests.stream()
            .map(RecipeIngredientWriteRequest::getIngredientVariantId)
            .collect(Collectors.toSet());
        return ingredientVariantRepository.findAllById(ids)
            .stream()
            .collect(Collectors.toMap(IngredientVariant::getId, Function.identity()));
    }

    @NonNull
    private Map<UUID, CustomUnit> findCustomUnits(@NonNull final List<RecipeIngredientWriteRequest> requests) {
        final var ids = requests.stream()
            .map(RecipeIngredientWriteRequest::getCustomUnitId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());
        return customUnitRepository.findAllById(ids)
            .stream()
            .collect(Collectors.toMap(CustomUnit::getId, Function.identity()));
    }

    private void validateAmountAndUnit(@NonNull final RecipeIngredientWriteRequest request) {
        if (!Double.isFinite(request.getAmount())) {
            throw new BadRequestException("The amount of a recipe ingredient must be finite.");
        }
        if ((request.getUnit() == null) == (request.getCustomUnitId() == null)) {
            throw new BadRequestException("A recipe ingredient must have either a unit or a custom unit.");
        }
    }

    @Nullable
    private CustomUnit resolveCustomUnit(
        @Nullable final UUID customUnitId,
        @NonNull final Map<UUID, CustomUnit> customUnits,
        @NonNull final IngredientVariant ingredientVariant
    ) {
        if (customUnitId == null) {
            return null;
        }
        return Optional.ofNullable(customUnits.get(customUnitId))
            .filter(customUnit -> Objects.equals(customUnit.getIngredient(), ingredientVariant.getIngredient()))
            .orElseThrow(() -> new BadRequestException(String.format(
                "Custom unit %s not found for the ingredient of variant %s",
                customUnitId,
                ingredientVariant.getId()
            )));
    }
}
