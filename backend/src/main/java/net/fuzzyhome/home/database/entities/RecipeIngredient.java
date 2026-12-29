package net.fuzzyhome.home.database.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.Objects;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import net.fuzzyhome.home.database.enums.GenericUnit;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

/**
 * A line in the ingredient list of a recipe.
 * It is either an ingredient or a sub-recipe, so exactly one of {@link #ingredientVariant} and {@link #subRecipe} must
 * be set. The amount of an ingredient is measured in either {@link #unit} or {@link #customUnit}. Exactly one of them
 * must be set. The amount of a sub-recipe is the number of its portions, so neither of them must be set.
 * Consecutive lines with the same {@link #groupName} form a group. Lines without a group come first.
 */
@AllArgsConstructor
@Builder
@Entity
@Getter
@NoArgsConstructor
@Setter
@Table(
    uniqueConstraints = @UniqueConstraint(
        name = "uc_recipeingredient_sort_order_per_recipe", columnNames = {"recipe_id", "sort_order"}
    ), indexes = {
    @Index(name = "idx_recipeingredient_ingredient_variant", columnList = "ingredient_variant_id"),
    @Index(name = "idx_recipeingredient_custom_unit", columnList = "custom_unit_id"),
    @Index(name = "idx_recipeingredient_sub_recipe", columnList = "sub_recipe_id")
}
)
public class RecipeIngredient {
    @Column(nullable = false)
    @GeneratedValue(strategy = GenerationType.UUID)
    @Id
    @Nullable
    private UUID id;

    @Column(nullable = false)
    @NonNull
    private Integer sortOrder;

    @Column(length = 100)
    @Nullable
    private String groupName;

    @Column(nullable = false)
    @NonNull
    private Double amount;

    @Enumerated(EnumType.STRING)
    @Nullable
    private GenericUnit unit;

    @JoinColumn
    @ManyToOne(fetch = FetchType.LAZY)
    @Nullable
    private CustomUnit customUnit;

    @JoinColumn
    @ManyToOne(fetch = FetchType.LAZY)
    @Nullable
    private IngredientVariant ingredientVariant;

    @JoinColumn
    @ManyToOne(fetch = FetchType.LAZY)
    @Nullable
    private Recipe subRecipe;

    @JoinColumn(nullable = false)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @Nullable
    private Recipe recipe;

    @Override
    public boolean equals(@Nullable final Object other) {
        if (other instanceof final RecipeIngredient recipeIngredient) {
            return Objects.equals(this.getId(), recipeIngredient.getId());
        }
        return false;
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
