package net.fuzzyhome.home.database.entities;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

@AllArgsConstructor
@BatchSize(size = 100)
@Builder
@Entity
@Getter
@NoArgsConstructor
@Setter
@Table(
    uniqueConstraints = @UniqueConstraint(name = "uc_recipe_name", columnNames = "name")
)
public class Recipe {
    @Column(nullable = false)
    @GeneratedValue(strategy = GenerationType.UUID)
    @Id
    @Nullable
    private UUID id;

    @Column(nullable = false)
    @NonNull
    private String name;

    @Column(nullable = false)
    @NonNull
    private Integer portions;

    @Column(length = 2048)
    @Nullable
    private String sourceUrl;

    @Column(nullable = false)
    @NonNull
    private Boolean favorite;

    @BatchSize(size = 100)
    @JoinTable(
        name = "recipe_label",
        joinColumns = @JoinColumn(name = "recipe_id"),
        inverseJoinColumns = @JoinColumn(name = "label_id")
    )
    @ManyToMany(fetch = FetchType.LAZY)
    @Nullable
    private Set<Label> labels;

    @BatchSize(size = 100)
    @Nullable
    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.LAZY, mappedBy = "recipe", orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<RecipeIngredient> recipeIngredients;

    @BatchSize(size = 100)
    @Nullable
    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.LAZY, mappedBy = "recipe", orphanRemoval = true)
    @OrderBy("stepNumber ASC")
    private List<RecipeInstruction> recipeInstructions;

    @Override
    public boolean equals(@Nullable final Object other) {
        if (other instanceof final Recipe recipe) {
            return Objects.equals(this.getId(), recipe.getId());
        }
        return false;
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
