-- Requires the data from ingredient_testdata.sql.
-- Clear existing data (optional, use with caution)
-- TRUNCATE TABLE recipe_label, label, recipe_instruction, recipe_ingredient, recipe CASCADE;

BEGIN;

INSERT INTO recipe (id, name, portions)
VALUES (gen_random_uuid(), 'Pancakes', 4),
       (gen_random_uuid(), 'Overnight Oats', 1),
       (gen_random_uuid(), 'Red Lentil Curry', 4),
       (gen_random_uuid(), 'Baked Salmon with Quinoa', 2),
       (gen_random_uuid(), 'Chicken and Broccoli Rice Bowl', 3),
       (gen_random_uuid(), 'Black Bean Quinoa Salad', 4),
       (gen_random_uuid(), 'Creamy Spinach Pasta', 2),
       (gen_random_uuid(), 'Honey Soy Chicken Thighs', 4),
       (gen_random_uuid(), 'Avocado Egg Bowl', 1),
       (gen_random_uuid(), 'Peanut Butter Energy Bites', 20),
       (gen_random_uuid(), 'Banana Yogurt Smoothie', 2),
       -- Only ingredients
       (gen_random_uuid(), 'Cucumber Tomato Salad', 2),
       -- Only instructions
       (gen_random_uuid(), 'Leftovers', 1),
       -- Neither ingredients nor instructions
       (gen_random_uuid(), 'Recipe Idea', 1),
       -- Long name
       (gen_random_uuid(), 'Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 8);

-- Unknown ingredients, variants or custom units lead to NULL values, which are rejected by the constraints.
INSERT INTO recipe_ingredient (id, recipe_id, ingredient_variant_id, sort_order, amount, unit, custom_unit_id)
SELECT gen_random_uuid(), r.id, v.id, line.sort_order, line.amount, line.unit, c.id
FROM (VALUES
          -- Same ingredient twice (butter for the batter and for the pan)
          ('Pancakes', 1, 'All-Purpose Flour', 'White, Bleached', 1.5, 'CUP', NULL),
          ('Pancakes', 2, 'Whole Milk', 'Standard 3.5%', 300, 'MILLILITER', NULL),
          ('Pancakes', 3, 'Chicken Egg', 'Large', 100, 'GRAM', NULL),
          ('Pancakes', 4, 'Butter', 'Unsalted', 2, 'TABLESPOON', NULL),
          ('Pancakes', 5, 'Sea Salt', 'Fine Grain', 0.25, 'TEASPOON', NULL),
          ('Pancakes', 6, 'Butter', 'Unsalted', 1, 'TABLESPOON', NULL),
          ('Pancakes', 7, 'Maple Syrup', 'Grade A Amber', 2, NULL, 'Shot'),

          ('Overnight Oats', 1, 'Rolled Oats', 'Old Fashioned', 0.5, 'CUP', NULL),
          ('Overnight Oats', 2, 'Whole Milk', 'Standard 3.5%', 0.5, 'CUP', NULL),
          ('Overnight Oats', 3, 'Greek Yogurt', 'Non-Fat, Plain', 85, 'GRAM', NULL),
          ('Overnight Oats', 4, 'Honey', 'Raw Wildflower', 1, 'TABLESPOON', NULL),
          ('Overnight Oats', 5, 'Almonds', 'Whole, Raw', 14, 'GRAM', NULL),

          ('Red Lentil Curry', 1, 'Olive Oil', 'Extra Virgin', 1, 'TABLESPOON', NULL),
          ('Red Lentil Curry', 2, 'Yellow Onion', 'Raw, Chopped', 150, 'GRAM', NULL),
          ('Red Lentil Curry', 3, 'Garlic', 'Fresh Clove', 9, 'GRAM', NULL),
          ('Red Lentil Curry', 4, 'Red Lentils', 'Dry', 250, 'GRAM', NULL),
          ('Red Lentil Curry', 5, 'Coconut Milk', 'Full Fat', 1, NULL, 'Can'),
          ('Red Lentil Curry', 6, 'Spinach', 'Baby Spinach', 100, 'GRAM', NULL),
          ('Red Lentil Curry', 7, 'Sea Salt', 'Fine Grain', 1, 'TEASPOON', NULL),

          ('Baked Salmon with Quinoa', 1, 'Salmon', 'Atlantic, Farmed', 0.75, 'POUND', NULL),
          ('Baked Salmon with Quinoa', 2, 'Quinoa', 'White, Cooked', 2, 'CUP', NULL),
          ('Baked Salmon with Quinoa', 3, 'Olive Oil', 'Extra Virgin', 15, 'MILLILITER', NULL),
          ('Baked Salmon with Quinoa', 4, 'Sea Salt', 'Fine Grain', 0.5, 'TEASPOON', NULL),

          -- Variant without nutrition values (steamed broccoli)
          ('Chicken and Broccoli Rice Bowl', 1, 'Brown Rice', 'Long Grain, Dry', 225, 'GRAM', NULL),
          ('Chicken and Broccoli Rice Bowl', 2, 'Chicken Breast', 'Cooked, Grilled', 400, 'GRAM', NULL),
          ('Chicken and Broccoli Rice Bowl', 3, 'Broccoli', 'Steamed (Minimal info)', 300, 'GRAM', NULL),
          ('Chicken and Broccoli Rice Bowl', 4, 'Soy Sauce', 'Regular', 3, 'TABLESPOON', NULL),

          ('Black Bean Quinoa Salad', 1, 'Quinoa', 'White, Cooked', 3, 'CUP', NULL),
          ('Black Bean Quinoa Salad', 2, 'Black Beans', 'Canned, Drained', 260, 'GRAM', NULL),
          ('Black Bean Quinoa Salad', 3, 'Avocado', 'Hass, Raw', 1.5, NULL, 'Medium Fruit'),
          ('Black Bean Quinoa Salad', 4, 'Olive Oil', 'Extra Virgin', 2, 'TABLESPOON', NULL),

          -- Variant without unit, serving size and nutrition values (pasta)
          ('Creamy Spinach Pasta', 1, 'Fusilli Pasta', 'Unknown Prep (Missing Unit/Size)', 200, 'GRAM', NULL),
          ('Creamy Spinach Pasta', 2, 'Spinach', 'Baby Spinach', 150, 'GRAM', NULL),
          ('Creamy Spinach Pasta', 3, 'Greek Yogurt', 'Non-Fat, Plain', 170, 'GRAM', NULL),
          ('Creamy Spinach Pasta', 4, 'Garlic', 'Fresh Clove', 6, 'GRAM', NULL),

          ('Honey Soy Chicken Thighs', 1, 'Chicken Thigh', 'Skin-on, Bone-in', 1, 'KILOGRAM', NULL),
          ('Honey Soy Chicken Thighs', 2, 'Honey', 'Raw Wildflower', 80, 'GRAM', NULL),
          ('Honey Soy Chicken Thighs', 3, 'Soy Sauce', 'Regular', 4, 'TABLESPOON', NULL),
          ('Honey Soy Chicken Thighs', 4, 'Garlic', 'Fresh Clove', 12, 'GRAM', NULL),

          ('Avocado Egg Bowl', 1, 'Avocado', 'Hass, Raw', 1, NULL, 'Medium Fruit'),
          ('Avocado Egg Bowl', 2, 'Chicken Egg', 'Large', 100, 'GRAM', NULL),
          ('Avocado Egg Bowl', 3, 'Sea Salt', 'Fine Grain', 300, 'MILLIGRAM', NULL),

          -- Unit that cannot be converted (peanut butter is served in tablespoons, but has no weight-volume conversion)
          ('Peanut Butter Energy Bites', 1, 'Peanut Butter', 'Creamy', 1, NULL, 'Small Jar'),
          ('Peanut Butter Energy Bites', 2, 'Rolled Oats', 'Old Fashioned', 2, 'CUP', NULL),
          ('Peanut Butter Energy Bites', 3, 'Honey', 'Raw Wildflower', 0.33, 'CUP', NULL),
          ('Peanut Butter Energy Bites', 4, 'Almonds', 'Whole, Raw', 2, 'OUNCE', NULL),

          ('Banana Yogurt Smoothie', 1, 'Banana', 'Medium', 236, 'GRAM', NULL),
          ('Banana Yogurt Smoothie', 2, 'Greek Yogurt', 'Non-Fat, Plain', 170, 'GRAM', NULL),
          ('Banana Yogurt Smoothie', 3, 'Whole Milk', 'Standard 3.5%', 0.25, 'LITER', NULL),

          -- Variants without unit (tomato) and without serving size (cucumber)
          ('Cucumber Tomato Salad', 1, 'Cucumber', 'English, Seedless', 300, 'GRAM', NULL),
          ('Cucumber Tomato Salad', 2, 'Tomato', 'Roma', 240, 'GRAM', NULL),
          ('Cucumber Tomato Salad', 3, 'Olive Oil', 'Extra Virgin', 1, 'FLUID_OUNCE', NULL),

          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 1, 'Chicken Thigh', 'Skin-on, Bone-in', 1.5, 'KILOGRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 2, 'Olive Oil', 'Extra Virgin', 3, 'TABLESPOON', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 3, 'Yellow Onion', 'Raw, Chopped', 300, 'GRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 4, 'Garlic', 'Fresh Clove', 24, 'GRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 5, 'Tomato', 'Roma', 800, 'GRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 6, 'Black Beans', 'Canned, Drained', 520, 'GRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 7, 'Brown Rice', 'Long Grain, Dry', 600, 'GRAM', NULL),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 8, 'Sea Salt', 'Fine Grain', 2, 'TEASPOON', NULL)
     ) AS line (recipe, sort_order, ingredient, variant, amount, unit, custom_unit)
         LEFT JOIN recipe r ON r.name = line.recipe
         LEFT JOIN ingredient i ON i.name = line.ingredient
         LEFT JOIN ingredient_variant v ON v.ingredient_id = i.id AND v.description = line.variant
         LEFT JOIN custom_unit c ON c.ingredient_id = i.id AND c.name = line.custom_unit;

-- Sub-recipe between ingredients
INSERT INTO recipe (id, name, portions)
VALUES (gen_random_uuid(), 'Guacamole', 4),
       (gen_random_uuid(), 'Chicken Rice Bowl with Guacamole', 2);

INSERT INTO recipe_ingredient (id, recipe_id, ingredient_variant_id, sub_recipe_id, sort_order, amount, unit, custom_unit_id)
SELECT gen_random_uuid(), r.id, v.id, s.id, line.sort_order, line.amount, line.unit, c.id
FROM (VALUES
          ('Guacamole', 1, 'Avocado', 'Hass, Raw', NULL, 2, NULL, 'Medium Fruit'),
          ('Guacamole', 2, 'Yellow Onion', 'Raw, Chopped', NULL, 40, 'GRAM', NULL),
          ('Guacamole', 3, 'Sea Salt', 'Fine Grain', NULL, 0.5, 'TEASPOON', NULL),
          ('Chicken Rice Bowl with Guacamole', 1, 'Brown Rice', 'Long Grain, Dry', NULL, 150, 'GRAM', NULL),
          ('Chicken Rice Bowl with Guacamole', 2, NULL, NULL, 'Guacamole', 2, NULL, NULL),
          ('Chicken Rice Bowl with Guacamole', 3, 'Chicken Breast', 'Cooked, Grilled', NULL, 300, 'GRAM', NULL)
     ) AS line (recipe, sort_order, ingredient, variant, sub_recipe, amount, unit, custom_unit)
         LEFT JOIN recipe r ON r.name = line.recipe
         LEFT JOIN recipe s ON s.name = line.sub_recipe
         LEFT JOIN ingredient i ON i.name = line.ingredient
         LEFT JOIN ingredient_variant v ON v.ingredient_id = i.id AND v.description = line.variant
         LEFT JOIN custom_unit c ON c.ingredient_id = i.id AND c.name = line.custom_unit;

-- Groups after an ingredient without a group, and the same ingredient in several groups
INSERT INTO recipe (id, name, portions)
VALUES (gen_random_uuid(), 'Banana Layer Cake', 12);

INSERT INTO recipe_ingredient (id, recipe_id, ingredient_variant_id, sort_order, group_name, amount, unit)
SELECT gen_random_uuid(), r.id, v.id, line.sort_order, line.group_name, line.amount, line.unit
FROM (VALUES
          ('Banana Layer Cake', 1, NULL, 'Sea Salt', 'Fine Grain', 0.5, 'TEASPOON'),
          ('Banana Layer Cake', 2, 'Base dough', 'All-Purpose Flour', 'White, Bleached', 250, 'GRAM'),
          ('Banana Layer Cake', 3, 'Base dough', 'Butter', 'Unsalted', 125, 'GRAM'),
          ('Banana Layer Cake', 4, 'Base dough', 'Chicken Egg', 'Large', 150, 'GRAM'),
          ('Banana Layer Cake', 5, 'Filling', 'Banana', 'Medium', 350, 'GRAM'),
          ('Banana Layer Cake', 6, 'Filling', 'Greek Yogurt', 'Non-Fat, Plain', 200, 'GRAM'),
          ('Banana Layer Cake', 7, 'Icing', 'Butter', 'Unsalted', 100, 'GRAM'),
          ('Banana Layer Cake', 8, 'Icing', 'Honey', 'Raw Wildflower', 3, 'TABLESPOON')
     ) AS line (recipe, sort_order, group_name, ingredient, variant, amount, unit)
         LEFT JOIN recipe r ON r.name = line.recipe
         LEFT JOIN ingredient i ON i.name = line.ingredient
         LEFT JOIN ingredient_variant v ON v.ingredient_id = i.id AND v.description = line.variant;

INSERT INTO recipe_instruction (id, recipe_id, step_number, instruction)
SELECT gen_random_uuid(), r.id, step.step_number, step.instruction
FROM (VALUES
          ('Pancakes', 1, 'Melt the butter for the batter and let it cool slightly.'),
          ('Pancakes', 2, 'Whisk the milk, eggs and melted butter together.'),
          ('Pancakes', 3, 'Add the flour and salt and stir until just combined. A few lumps are fine.'),
          ('Pancakes', 4, 'Let the batter rest for 10 minutes.'),
          ('Pancakes', 5, 'Heat the remaining butter in a pan and fry the pancakes until golden on both sides.'),
          ('Pancakes', 6, 'Serve with maple syrup.'),

          ('Overnight Oats', 1, 'Mix all ingredients except the almonds in a jar.'),
          ('Overnight Oats', 2, 'Refrigerate overnight.'),
          ('Overnight Oats', 3, 'Chop the almonds and sprinkle them on top.'),

          ('Red Lentil Curry', 1, 'Heat the oil and cook the onion until soft.'),
          ('Red Lentil Curry', 2, 'Add the garlic and cook for one minute.'),
          ('Red Lentil Curry', 3, 'Add the lentils, coconut milk and 400 ml of water. Simmer for 20 minutes.'),
          ('Red Lentil Curry', 4, 'Stir in the spinach until wilted and season with salt.'),

          ('Baked Salmon with Quinoa', 1, 'Preheat the oven to 200 °C.'),
          ('Baked Salmon with Quinoa', 2, 'Brush the salmon with the oil, season with salt and bake for 12 to 15 minutes.'),
          ('Baked Salmon with Quinoa', 3, 'Serve on the warm quinoa.'),

          ('Chicken and Broccoli Rice Bowl', 1, 'Cook the rice according to the package.'),
          ('Chicken and Broccoli Rice Bowl', 2, 'Slice the grilled chicken.'),
          ('Chicken and Broccoli Rice Bowl', 3, 'Divide rice, chicken and broccoli between bowls and drizzle with soy sauce.'),

          ('Black Bean Quinoa Salad', 1, 'Dice the avocado.'),
          ('Black Bean Quinoa Salad', 2, 'Toss all ingredients together and serve.'),

          ('Guacamole', 1, 'Mash the avocados and stir in the onion and salt.'),

          ('Chicken Rice Bowl with Guacamole', 1, 'Cook the rice and slice the chicken.'),
          ('Chicken Rice Bowl with Guacamole', 2, 'Serve both with the guacamole.'),

          ('Banana Layer Cake', 1, 'Mix the base dough with the salt and bake it at 180 °C for 30 minutes.'),
          ('Banana Layer Cake', 2, 'Halve the cooled cake and fill it with the sliced bananas and the yogurt.'),
          ('Banana Layer Cake', 3, 'Beat the butter with the honey and spread the icing on top.'),

          ('Creamy Spinach Pasta', 1, 'Cook the pasta in salted water. Keep a cup of the cooking water.'),
          ('Creamy Spinach Pasta', 2, 'Cook the garlic and spinach in a pan until the spinach is wilted.'),
          ('Creamy Spinach Pasta', 3, 'Take the pan off the heat and stir in the yogurt, the pasta and a splash of cooking water.'),

          ('Honey Soy Chicken Thighs', 1, 'Mix the honey, soy sauce and finely chopped garlic.'),
          ('Honey Soy Chicken Thighs', 2, 'Marinate the chicken for at least 30 minutes.'),
          ('Honey Soy Chicken Thighs', 3, 'Bake at 200 °C for 40 minutes, basting halfway through.'),

          -- Single step
          ('Avocado Egg Bowl', 1, 'Boil the eggs for 7 minutes, then serve them on the sliced avocado with a pinch of salt.'),

          ('Peanut Butter Energy Bites', 1, 'Chop the almonds.'),
          ('Peanut Butter Energy Bites', 2, 'Mix all ingredients and chill for 30 minutes.'),
          ('Peanut Butter Energy Bites', 3, 'Roll into 20 balls.'),

          ('Banana Yogurt Smoothie', 1, 'Blend everything until smooth.'),

          ('Leftovers', 1, 'Check the fridge.'),
          ('Leftovers', 2, 'Reheat whatever is still good.'),

          -- Long text and line breaks
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 1, 'Pat the chicken dry and season it with the salt. Heat the oil in a large, heavy pot over medium-high heat and brown the chicken in batches, about 5 minutes per side. Do not rush this step and do not crowd the pot, because the browned bits on the bottom give the sauce most of its flavour. Set the chicken aside.'),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 2, 'Cook the onion in the same pot until golden, then add the garlic and cook for another minute.'),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 3, E'Chop the tomatoes and add them to the pot.\nReturn the chicken, cover, and simmer on low heat for 90 minutes.'),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 4, 'Cook the rice in a separate pot.'),
          ('Grandma''s Slow-Simmered Sunday Chicken with Garlic, Tomatoes, Black Beans and Brown Rice', 5, 'Stir in the beans, simmer for another 10 minutes and serve with the rice.')
     ) AS step (recipe, step_number, instruction)
         LEFT JOIN recipe r ON r.name = step.recipe;

INSERT INTO label (id, name)
VALUES (gen_random_uuid(), 'Breakfast'),
       (gen_random_uuid(), 'Quick'),
       (gen_random_uuid(), 'Vegan'),
       (gen_random_uuid(), 'Vegetarian'),
       (gen_random_uuid(), 'High Protein');

INSERT INTO recipe_label (recipe_id, label_id)
SELECT r.id, l.id
FROM (VALUES
          ('Pancakes', 'Breakfast'),
          ('Pancakes', 'Vegetarian'),
          ('Overnight Oats', 'Breakfast'),
          ('Overnight Oats', 'Quick'),
          ('Overnight Oats', 'Vegetarian'),
          ('Red Lentil Curry', 'Vegan'),
          ('Baked Salmon with Quinoa', 'High Protein'),
          ('Chicken and Broccoli Rice Bowl', 'High Protein'),
          ('Black Bean Quinoa Salad', 'Vegan'),
          ('Avocado Egg Bowl', 'Breakfast'),
          ('Avocado Egg Bowl', 'Quick'),
          ('Banana Yogurt Smoothie', 'Quick'),
          ('Guacamole', 'Vegan')
     ) AS assignment (recipe, label)
         LEFT JOIN recipe r ON r.name = assignment.recipe
         LEFT JOIN label l ON l.name = assignment.label;

COMMIT;
