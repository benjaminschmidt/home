ALTER TABLE recipe_ingredient
    ADD COLUMN group_name VARCHAR(100);

-- Ingredients without a group have no name instead of a blank one.
ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_group_name_not_blank CHECK (TRIM(group_name) <> '');
