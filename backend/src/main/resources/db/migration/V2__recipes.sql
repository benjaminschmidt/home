CREATE TABLE recipe
(
    id       UUID         NOT NULL,
    name     VARCHAR(255) NOT NULL,
    portions INTEGER      NOT NULL,
    CONSTRAINT pk_recipe PRIMARY KEY (id)
);

CREATE TABLE recipe_ingredient
(
    id                    UUID             NOT NULL,
    recipe_id             UUID             NOT NULL,
    ingredient_variant_id UUID             NOT NULL,
    sort_order            INTEGER          NOT NULL,
    amount                DOUBLE PRECISION NOT NULL,
    unit                  VARCHAR(255),
    custom_unit_id        UUID,
    CONSTRAINT pk_recipeingredient PRIMARY KEY (id)
);

CREATE TABLE recipe_instruction
(
    id          UUID    NOT NULL,
    recipe_id   UUID    NOT NULL,
    step_number INTEGER NOT NULL,
    instruction TEXT    NOT NULL,
    CONSTRAINT pk_recipeinstruction PRIMARY KEY (id)
);

ALTER TABLE recipe
    ADD CONSTRAINT uc_recipe_name UNIQUE (name);

ALTER TABLE recipe
    ADD CONSTRAINT check_recipe_portions_positive CHECK (portions > 0);

-- Deferred, because Hibernate updates rows one by one, so reordering causes temporary duplicates.
ALTER TABLE recipe_ingredient
    ADD CONSTRAINT uc_recipeingredient_sort_order_per_recipe UNIQUE (recipe_id, sort_order)
        DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_amount_positive CHECK (amount > 0);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT check_recipeingredient_exactly_one_unit CHECK (num_nonnulls(unit, custom_unit_id) = 1);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT FK_RECIPEINGREDIENT_ON_RECIPE FOREIGN KEY (recipe_id) REFERENCES recipe (id);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT FK_RECIPEINGREDIENT_ON_INGREDIENTVARIANT FOREIGN KEY (ingredient_variant_id) REFERENCES ingredient_variant (id);

CREATE INDEX idx_recipeingredient_ingredient_variant ON recipe_ingredient (ingredient_variant_id);

ALTER TABLE recipe_ingredient
    ADD CONSTRAINT FK_RECIPEINGREDIENT_ON_CUSTOMUNIT FOREIGN KEY (custom_unit_id) REFERENCES custom_unit (id);

CREATE INDEX idx_recipeingredient_custom_unit ON recipe_ingredient (custom_unit_id);

-- Deferred for the same reason as uc_recipeingredient_sort_order_per_recipe.
ALTER TABLE recipe_instruction
    ADD CONSTRAINT uc_recipeinstruction_step_number_per_recipe UNIQUE (recipe_id, step_number)
        DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE recipe_instruction
    ADD CONSTRAINT FK_RECIPEINSTRUCTION_ON_RECIPE FOREIGN KEY (recipe_id) REFERENCES recipe (id);
