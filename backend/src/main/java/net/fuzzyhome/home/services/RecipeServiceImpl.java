package net.fuzzyhome.home.services;

import jakarta.transaction.Transactional;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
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
import net.fuzzyhome.home.database.entities.Label;
import net.fuzzyhome.home.database.entities.Recipe;
import net.fuzzyhome.home.database.entities.RecipeIngredient;
import net.fuzzyhome.home.database.entities.RecipeInstruction;
import net.fuzzyhome.home.database.repositories.CustomUnitRepository;
import net.fuzzyhome.home.database.repositories.IngredientVariantRepository;
import net.fuzzyhome.home.database.repositories.LabelRepository;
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
    private final LabelRepository labelRepository;
    private final RecipeIngredientMapper recipeIngredientMapper;
    private final RecipeInstructionMapper recipeInstructionMapper;
    private final RecipeMapper recipeMapper;
    private final RecipeRepository recipeRepository;

    @NonNull
    @Override
    public List<RecipeDto> getAllRecipes(
        @NonNull final Integer page,
        @NonNull final Integer size,
        @Nullable final String search,
        @Nullable final String label
    ) {
        final var sort = Sort.by(Sort.Order.desc("favorite"), Sort.Order.asc("name"));
        final var pageRequest = PageRequest.of(page, size, sort);
        // An empty search matches all names.
        final var trimmedSearch = StringUtils.trimToEmpty(search);
        return Optional.ofNullable(StringUtils.trimToNull(label))
            .map(l -> recipeRepository.findByNameContainingIgnoreCaseAndLabelsNameIgnoreCase(
                trimmedSearch,
                l,
                pageRequest
            ))
            .orElseGet(() -> recipeRepository.findByNameContainingIgnoreCase(trimmedSearch, pageRequest))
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
        replaceLabels(recipe, recipeWriteRequest.getLabels());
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
        replaceLabels(recipe, recipeWriteRequest.getLabels());
        final var savedRecipe = recipeRepository.save(recipe);
        labelRepository.deleteUnused();
        return recipeMapper.mapRecipeToDto(savedRecipe);
    }

    @Override
    public void deleteRecipe(@NonNull final UUID recipeId) {
        final var usages = recipeRepository.findDistinctByRecipeIngredientsSubRecipeIdOrderByName(recipeId);
        if (!usages.isEmpty()) {
            throw new BadRequestException(String.format(
                "The recipe is used in other recipes: %s",
                usages.stream().map(Recipe::getName).collect(Collectors.joining(", "))
            ));
        }
        recipeRepository.deleteById(recipeId);
        labelRepository.deleteUnused();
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
        validateGroups(requests);
        final var ingredientVariants = findIngredientVariants(requests);
        final var customUnits = findCustomUnits(requests);
        final var subRecipes = findSubRecipes(requests);
        validateNotContained(recipe, subRecipes.values());

        final var newIngredients = new ArrayList<RecipeIngredient>();
        for (final var request : requests) {
            validateRecipeIngredient(request);
            final var ingredientVariant =
                resolve(request.getIngredientVariantId(), ingredientVariants, "Ingredient variant");
            newIngredients.add(recipeIngredientMapper.mapWriteRequestToRecipeIngredient(
                request,
                recipe,
                newIngredients.size() + 1,
                ingredientVariant,
                resolveCustomUnit(request.getCustomUnitId(), customUnits, ingredientVariant),
                resolve(request.getSubRecipeId(), subRecipes, "Sub-recipe")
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

    private void replaceLabels(@NonNull final Recipe recipe, @NonNull final List<String> names) {
        final var newLabels = new HashSet<Label>();
        for (final var name : names) {
            newLabels.add(findOrCreateLabel(name));
        }

        final var labels = Objects.requireNonNull(recipe.getLabels());
        labels.clear();
        labels.addAll(newLabels);
    }

    /**
     * New labels are saved immediately, so that they have an id and are found if the name is repeated.
     */
    @NonNull
    private Label findOrCreateLabel(@NonNull final String name) {
        final var trimmedName = StringUtils.trimToNull(name);
        if (trimmedName == null) {
            throw new BadRequestException("The name of a label must not be blank.");
        }
        return labelRepository.findByNameIgnoreCase(trimmedName)
            .orElseGet(() -> labelRepository.save(Label.builder().name(trimmedName).build()));
    }

    @NonNull
    private Map<UUID, IngredientVariant> findIngredientVariants(
        @NonNull final List<RecipeIngredientWriteRequest> requests
    ) {
        final var ids = requests.stream()
            .map(RecipeIngredientWriteRequest::getIngredientVariantId)
            .filter(Objects::nonNull)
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

    @NonNull
    private Map<UUID, Recipe> findSubRecipes(@NonNull final List<RecipeIngredientWriteRequest> requests) {
        final var ids = requests.stream()
            .map(RecipeIngredientWriteRequest::getSubRecipeId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());
        return recipeRepository.findAllById(ids)
            .stream()
            .collect(Collectors.toMap(Recipe::getId, Function.identity()));
    }

    /**
     * Prevents cycles, because a recipe that contains itself has no finite list of ingredients.
     */
    private void validateNotContained(@NonNull final Recipe recipe, @NonNull final Collection<Recipe> subRecipes) {
        if (recipe.getId() == null) {
            // Other recipes cannot refer to a recipe that is not saved yet.
            return;
        }
        final var visitedIds = new HashSet<UUID>();
        final var remaining = new ArrayDeque<>(subRecipes);
        while (!remaining.isEmpty()) {
            final var current = remaining.pop();
            if (Objects.equals(current.getId(), recipe.getId())) {
                throw new BadRequestException("A recipe must not contain itself, not even through its sub-recipes.");
            }
            if (visitedIds.add(current.getId())) {
                Optional.ofNullable(current.getRecipeIngredients())
                    .orElse(List.of())
                    .stream()
                    .map(RecipeIngredient::getSubRecipe)
                    .filter(Objects::nonNull)
                    .forEach(remaining::push);
            }
        }
    }

    /**
     * Groups are only defined by the names on consecutive lines, so a group must not be interrupted by other lines.
     */
    private void validateGroups(@NonNull final List<RecipeIngredientWriteRequest> requests) {
        final var visitedNames = new HashSet<String>();
        String currentName = null;
        for (final var request : requests) {
            final var name = StringUtils.trimToNull(request.getGroupName());
            if (name == null && request.getGroupName() != null) {
                throw new BadRequestException("The name of an ingredient group must not be blank.");
            }
            if (Objects.equals(name, currentName)) {
                continue;
            }
            if (name == null) {
                throw new BadRequestException("Recipe ingredients without a group must come first.");
            }
            if (!visitedNames.add(name)) {
                throw new BadRequestException(String.format(
                    "The recipe ingredients of a group must be consecutive: %s",
                    name
                ));
            }
            currentName = name;
        }
    }

    private void validateRecipeIngredient(@NonNull final RecipeIngredientWriteRequest request) {
        if (!Double.isFinite(request.getAmount())) {
            throw new BadRequestException("The amount of a recipe ingredient must be finite.");
        }
        if ((request.getIngredientVariantId() == null) == (request.getSubRecipeId() == null)) {
            throw new BadRequestException(
                "A recipe ingredient must have either an ingredient variant or a sub-recipe."
            );
        }
        if (request.getSubRecipeId() != null) {
            if (request.getUnit() != null || request.getCustomUnitId() != null) {
                throw new BadRequestException("A sub-recipe is measured in portions and must not have a unit.");
            }
            return;
        }
        if ((request.getUnit() == null) == (request.getCustomUnitId() == null)) {
            throw new BadRequestException("A recipe ingredient must have either a unit or a custom unit.");
        }
    }

    @Nullable
    private <T> T resolve(@Nullable final UUID id, @NonNull final Map<UUID, T> entities, @NonNull final String label) {
        if (id == null) {
            return null;
        }
        return Optional.ofNullable(entities.get(id))
            .orElseThrow(() -> new BadRequestException(String.format("%s not found for id: %s", label, id)));
    }

    @Nullable
    private CustomUnit resolveCustomUnit(
        @Nullable final UUID customUnitId,
        @NonNull final Map<UUID, CustomUnit> customUnits,
        @Nullable final IngredientVariant ingredientVariant
    ) {
        if (customUnitId == null || ingredientVariant == null) {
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
