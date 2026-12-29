CREATE TABLE label
(
    id   UUID        NOT NULL,
    name VARCHAR(50) NOT NULL,
    CONSTRAINT pk_label PRIMARY KEY (id)
);

-- "Quick" and "quick" are the same label.
CREATE UNIQUE INDEX uc_label_name ON label (UPPER(name));

CREATE TABLE recipe_label
(
    recipe_id UUID NOT NULL,
    label_id  UUID NOT NULL,
    CONSTRAINT pk_recipelabel PRIMARY KEY (recipe_id, label_id)
);

ALTER TABLE recipe_label
    ADD CONSTRAINT FK_RECIPELABEL_ON_RECIPE FOREIGN KEY (recipe_id) REFERENCES recipe (id);

ALTER TABLE recipe_label
    ADD CONSTRAINT FK_RECIPELABEL_ON_LABEL FOREIGN KEY (label_id) REFERENCES label (id);

-- The primary key covers lookups by recipe, this index covers filtering by label.
CREATE INDEX idx_recipelabel_label ON recipe_label (label_id);
