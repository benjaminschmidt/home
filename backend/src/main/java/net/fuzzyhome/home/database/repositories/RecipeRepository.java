package net.fuzzyhome.home.database.repositories;

import java.util.List;
import java.util.UUID;
import net.fuzzyhome.home.database.entities.Recipe;
import org.jspecify.annotations.NonNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecipeRepository extends JpaRepository<@NonNull Recipe, @NonNull UUID> {
    @NonNull
    Page<Recipe> findByNameContainingIgnoreCase(@NonNull final String search, @NonNull final Pageable pageable);

    @NonNull
    Page<Recipe> findByNameContainingIgnoreCaseAndLabelsNameIgnoreCase(
        @NonNull final String search,
        @NonNull final String label,
        @NonNull final Pageable pageable
    );

    @NonNull
    List<Recipe> findDistinctByRecipeIngredientsSubRecipeIdOrderByName(@NonNull final UUID subRecipeId);
}
