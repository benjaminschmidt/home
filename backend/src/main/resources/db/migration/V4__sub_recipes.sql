ALTER TABLE recipe_ingredient
    ADD COLUMN sub_recipe_id UUID;

ALTER TABLE recipe_ingredient
    ALTER COLUMN ingredient_variant_id DROP NOT NULL;

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT FK_RECIPEINGREDIENT_ON_SUBRECIPE FOREIGN KEY (sub_recipe_id) REFERENCES recipe (id);

CREATE INDEX idx_recipeingredient_sub_recipe ON recipe_ingredient (sub_recipe_id);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_variant_or_sub_recipe
        CHECK (num_nonnulls(ingredient_variant_id, sub_recipe_id) = 1);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_not_own_sub_recipe CHECK (sub_recipe_id <> recipe_id);

-- Ingredients need exactly one unit. The amount of a sub-recipe is measured in portions, so it has none.
ALTER TABLE recipe_ingredient
    DROP CONSTRAINT check_recipeingredient_exactly_one_unit;

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_unit
        CHECK (num_nonnulls(unit, custom_unit_id) = num_nonnulls(ingredient_variant_id));
