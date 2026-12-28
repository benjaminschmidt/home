package net.fuzzyhome.home.rest;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import jakarta.persistence.EntityManagerFactory;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import lombok.SneakyThrows;
import net.fuzzyhome.home.database.entities.CustomUnit;
import net.fuzzyhome.home.database.entities.Ingredient;
import net.fuzzyhome.home.database.entities.IngredientVariant;
import net.fuzzyhome.home.database.repositories.IngredientRepository;
import net.fuzzyhome.home.database.repositories.RecipeRepository;
import org.hibernate.SessionFactory;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.openapitools.model.GenericUnitDto;
import org.openapitools.model.RecipeDto;
import org.openapitools.model.RecipeIngredientDto;
import org.openapitools.model.RecipeIngredientWriteRequest;
import org.openapitools.model.RecipeInstructionDto;
import org.openapitools.model.RecipeInstructionWriteRequest;
import org.openapitools.model.RecipeWriteRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureEmbeddedDatabase
class RecipesApiITest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Autowired
    private IngredientRepository ingredientRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private RecipeRepository recipeRepository;

    private Ingredient milk;
    private Ingredient flour;

    @BeforeEach
    void setUp() {
        cleanUp();
        milk = createIngredient("Milk");
        flour = createIngredient("Flour");
    }

    /**
     * The database is shared with other tests, which cannot delete ingredients that are used in recipes.
     */
    @AfterEach
    void cleanUp() {
        recipeRepository.deleteAll();
        ingredientRepository.deleteAll();
    }

    @Test
    void createRecipe() {
        // when
        final var created = create(recipeRequest(
            "Pancakes",
            List.of(withUnit(flour, 200.0), withCustomUnit(milk, 1.5), withUnit(flour, 5.0)),
            "Mix", "Rest", "Fry"
        ));

        // then
        assertThat(created.getId()).isNotNull();
        final var fetched = fetch(created.getId());
        assertThat(fetched).isEqualTo(created);
        assertThat(fetched.getName()).isEqualTo("Pancakes");
        assertThat(fetched.getPortions()).isEqualTo(4);
        assertThat(fetched.getFavorite()).isFalse();
        assertThat(fetched.getRecipeIngredients())
            .extracting(
                RecipeIngredientDto::getAmount,
                RecipeIngredientDto::getUnit,
                RecipeIngredientDto::getCustomUnitId,
                RecipeIngredientDto::getIngredientVariantId,
                line -> line.getIngredient().getId()
            )
            .containsExactly(
                tuple(200.0, GenericUnitDto.GRAM, null, variantId(flour), flour.getId()),
                tuple(1.5, null, customUnitId(milk), variantId(milk), milk.getId()),
                tuple(5.0, GenericUnitDto.GRAM, null, variantId(flour), flour.getId())
            );
        assertThat(fetched.getRecipeIngredients()).extracting(RecipeIngredientDto::getIngredient)
            .allSatisfy(ingredient -> {
                assertThat(ingredient.getIngredientVariants()).hasSize(1);
                assertThat(ingredient.getCustomUnits()).hasSize(1);
            });
        assertThat(instructions(fetched)).containsExactly("Mix", "Rest", "Fry");
    }

    @Test
    void createRecipeWithEmptyLists() {
        final var created = create(recipeRequest("Pancakes", List.of()));

        assertThat(created.getRecipeIngredients()).isEmpty();
        assertThat(created.getRecipeInstructions()).isEmpty();
    }

    @SneakyThrows
    @Test
    void createRecipeRejectsDuplicateName() {
        create(recipeRequest("Pancakes", List.of()));

        performCreate(recipeRequest("Pancakes", List.of())).andExpect(status().isBadRequest());

        assertThat(recipeRepository.count()).isEqualTo(1);
    }

    @Test
    void createRecipeRejectsBothUnits() {
        assertIngredientRejected(line(variantId(milk), 1.0, GenericUnitDto.GRAM, customUnitId(milk)));
    }

    @Test
    void createRecipeRejectsMissingUnit() {
        assertIngredientRejected(line(variantId(milk), 1.0, null, null));
    }

    @Test
    void createRecipeRejectsCustomUnitOfOtherIngredient() {
        assertIngredientRejected(line(variantId(milk), 1.0, null, customUnitId(flour)));
    }

    @Test
    void createRecipeRejectsUnknownCustomUnit() {
        assertIngredientRejected(line(variantId(milk), 1.0, null, UUID.randomUUID()));
    }

    @Test
    void createRecipeRejectsUnknownVariant() {
        assertIngredientRejected(line(UUID.randomUUID(), 1.0, GenericUnitDto.GRAM, null));
    }

    @Test
    void createRecipeRejectsNonPositiveAmount() {
        assertIngredientRejected(line(variantId(milk), 0.0, GenericUnitDto.GRAM, null));
    }

    @ParameterizedTest
    @SneakyThrows
    @ValueSource(strings = {
        "{\"portions\": 1, \"favorite\": false, \"recipeIngredients\": [], \"recipeInstructions\": []}",
        "{\"name\": \"Cake\", \"portions\": 0, \"favorite\": false, \"recipeIngredients\": [], \"recipeInstructions\": []}",
        "{\"name\": \"Cake\", \"portions\": 1, \"recipeIngredients\": [], \"recipeInstructions\": []}",
        "{\"name\": \"Cake\", \"portions\": 1, \"favorite\": false, \"recipeIngredients\": [], \"recipeInstructions\": [{}]}"
    })
    void createRecipeRejectsInvalidBody(final String body) {
        mockMvc.perform(post("/recipes").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isBadRequest());

        assertThat(recipeRepository.count()).isZero();
    }

    @SneakyThrows
    @Test
    void createRecipeRejectsInfiniteAmount() {
        final var body = objectMapper.writeValueAsString(recipeRequest("Cake", List.of(withUnit(milk, 12345.0))))
            .replace("12345.0", "1e999");

        mockMvc.perform(post("/recipes").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isBadRequest());
    }

    @Test
    void updateRecipeReplacesLists() {
        // given
        final var created = create(recipeRequest(
            "Pancakes",
            List.of(withUnit(flour, 200.0), withCustomUnit(milk, 1.5)),
            "Mix", "Rest", "Fry"
        ));
        final var request = recipeRequest(
            "Waffles",
            List.of(withUnit(milk, 300.0), withUnit(flour, 200.0), withUnit(flour, 1.0)),
            "Fry", "Mix"
        );
        request.setPortions(2);
        request.setFavorite(true);

        // when
        final var updated = update(created.getId(), request);

        // then
        final var fetched = fetch(created.getId());
        assertThat(fetched).isEqualTo(updated);
        assertThat(fetched.getName()).isEqualTo("Waffles");
        assertThat(fetched.getPortions()).isEqualTo(2);
        assertThat(fetched.getFavorite()).isTrue();
        assertThat(fetched.getRecipeIngredients()).extracting(RecipeIngredientDto::getAmount)
            .containsExactly(300.0, 200.0, 1.0);
        assertThat(instructions(fetched)).containsExactly("Fry", "Mix");
        assertThat(jdbcTemplate.queryForList(
            "SELECT sort_order FROM recipe_ingredient ORDER BY sort_order", Integer.class
        )).containsExactly(1, 2, 3);
        assertThat(jdbcTemplate.queryForList(
            "SELECT step_number FROM recipe_instruction ORDER BY step_number", Integer.class
        )).containsExactly(1, 2);
    }

    @SneakyThrows
    @Test
    void updateRecipeRejectsInvalidIngredientWithoutChanges() {
        // given
        final var created = create(recipeRequest("Pancakes", List.of(withUnit(flour, 200.0)), "Mix"));
        final var request = recipeRequest(
            "Waffles",
            List.of(line(variantId(milk), 1.0, null, customUnitId(flour)))
        );

        // when
        performUpdate(created.getId(), request).andExpect(status().isBadRequest());

        // then
        assertThat(fetch(created.getId())).isEqualTo(created);
    }

    @SneakyThrows
    @Test
    void unknownRecipeIsNotFound() {
        mockMvc.perform(get("/recipes/{recipeId}", UUID.randomUUID())).andExpect(status().isNotFound());
        performUpdate(UUID.randomUUID(), recipeRequest("Cake", List.of())).andExpect(status().isNotFound());
    }

    @SneakyThrows
    @Test
    void deleteRecipe() {
        // given
        final var created = create(recipeRequest("Pancakes", List.of(withCustomUnit(milk, 1.0)), "Mix"));

        // when
        mockMvc.perform(delete("/recipes/{recipeId}", created.getId())).andExpect(status().isNoContent());

        // then
        assertThat(recipeRepository.count()).isZero();
        assertThat(ingredientRepository.count()).isEqualTo(2);
    }

    @SneakyThrows
    @Test
    void deletingUsedIngredientIsRejected() {
        create(recipeRequest("Pancakes", List.of(withCustomUnit(milk, 1.0))));

        mockMvc.perform(delete("/ingredients/{ingredientId}", milk.getId())).andExpect(status().isBadRequest());
        mockMvc.perform(delete("/ingredients/{ingredientId}/variants/{variantId}", milk.getId(), variantId(milk)))
            .andExpect(status().isBadRequest());
        mockMvc.perform(delete("/ingredients/{ingredientId}/custom-units/{unitId}", milk.getId(), customUnitId(milk)))
            .andExpect(status().isBadRequest());
    }

    @Test
    void listRecipesIsSortedPagedAndSearchable() {
        Stream.of("Waffles", "Apple cake", "Cheesecake", "Carrot CAKE")
            .forEach(name -> create(recipeRequest(name, List.of())));

        assertThat(list("0", "10", "")).extracting(RecipeDto::getName)
            .containsExactly("Apple cake", "Carrot CAKE", "Cheesecake", "Waffles");
        assertThat(list("0", "2", "cake")).extracting(RecipeDto::getName)
            .containsExactly("Apple cake", "Carrot CAKE");
        assertThat(list("1", "2", "cake")).extracting(RecipeDto::getName)
            .containsExactly("Cheesecake");
    }

    @Test
    void listRecipesStartsWithFavorites() {
        // given
        Stream.of("Apple cake", "Bread", "Carrot cake").forEach(name -> create(recipeRequest(name, List.of())));
        Stream.of("Waffles", "Cheesecake").forEach(name -> {
            final var request = recipeRequest(name, List.of());
            request.setFavorite(true);
            create(request);
        });

        // when / then
        assertThat(list("0", "3", "")).extracting(RecipeDto::getName)
            .containsExactly("Cheesecake", "Waffles", "Apple cake");
        assertThat(list("1", "3", "")).extracting(RecipeDto::getName)
            .containsExactly("Bread", "Carrot cake");
        assertThat(list("0", "10", "cake")).extracting(RecipeDto::getName)
            .containsExactly("Cheesecake", "Apple cake", "Carrot cake");
    }

    @Test
    void listRecipesNeedsConstantNumberOfQueries() {
        // given
        createRecipeWithOwnIngredients(0);
        final var queriesForOneRecipe = countQueriesOfList(1);
        IntStream.range(1, 6).forEach(this::createRecipeWithOwnIngredients);

        // when
        final var queriesForSixRecipes = countQueriesOfList(6);

        // then
        assertThat(queriesForSixRecipes).isPositive().isEqualTo(queriesForOneRecipe);
    }

    private void createRecipeWithOwnIngredients(final int number) {
        create(recipeRequest(
            "Recipe " + number,
            List.of(
                withUnit(createIngredient("First " + number), 1.0),
                withCustomUnit(createIngredient("Second " + number), 1.0)
            ),
            "Mix"
        ));
    }

    private long countQueriesOfList(final int expectedRecipes) {
        final var statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        try {
            statistics.clear();
            // A page larger than the result avoids the additional count query.
            assertThat(list("0", "100", "")).hasSize(expectedRecipes);
            return statistics.getPrepareStatementCount();
        } finally {
            statistics.setStatisticsEnabled(false);
        }
    }

    @SneakyThrows
    private void assertIngredientRejected(@NonNull final RecipeIngredientWriteRequest line) {
        performCreate(recipeRequest("Cake", List.of(line))).andExpect(status().isBadRequest());

        assertThat(recipeRepository.count()).isZero();
    }

    @NonNull
    private Ingredient createIngredient(@NonNull final String name) {
        final var variant = IngredientVariant.builder().description("Regular").defaultVariant(true).build();
        final var customUnit = CustomUnit.builder().name("Pack").build();
        final var ingredient = Ingredient.builder()
            .name(name)
            .ingredientVariants(List.of(variant))
            .customUnits(List.of(customUnit))
            .build();
        variant.setIngredient(ingredient);
        customUnit.setIngredient(ingredient);
        return ingredientRepository.saveAndFlush(ingredient);
    }

    @NonNull
    private UUID variantId(@NonNull final Ingredient ingredient) {
        return Objects.requireNonNull(Objects.requireNonNull(ingredient.getIngredientVariants()).getFirst().getId());
    }

    @NonNull
    private UUID customUnitId(@NonNull final Ingredient ingredient) {
        return Objects.requireNonNull(Objects.requireNonNull(ingredient.getCustomUnits()).getFirst().getId());
    }

    @NonNull
    private RecipeIngredientWriteRequest withUnit(@NonNull final Ingredient ingredient, final double amount) {
        return line(variantId(ingredient), amount, GenericUnitDto.GRAM, null);
    }

    @NonNull
    private RecipeIngredientWriteRequest withCustomUnit(@NonNull final Ingredient ingredient, final double amount) {
        return line(variantId(ingredient), amount, null, customUnitId(ingredient));
    }

    @NonNull
    private RecipeIngredientWriteRequest line(
        @NonNull final UUID variantId,
        final double amount,
        @Nullable final GenericUnitDto unit,
        @Nullable final UUID customUnitId
    ) {
        return RecipeIngredientWriteRequest.builder()
            .ingredientVariantId(variantId)
            .amount(amount)
            .unit(unit)
            .customUnitId(customUnitId)
            .build();
    }

    @NonNull
    private RecipeWriteRequest recipeRequest(
        @NonNull final String name,
        @NonNull final List<RecipeIngredientWriteRequest> ingredients,
        @NonNull final String... instructions
    ) {
        return RecipeWriteRequest.builder()
            .name(name)
            .portions(4)
            .favorite(false)
            .recipeIngredients(ingredients)
            .recipeInstructions(Stream.of(instructions)
                .map(instruction -> RecipeInstructionWriteRequest.builder().instruction(instruction).build())
                .toList())
            .build();
    }

    @NonNull
    private List<String> instructions(@NonNull final RecipeDto recipe) {
        return recipe.getRecipeInstructions().stream().map(RecipeInstructionDto::getInstruction).toList();
    }

    @SneakyThrows
    private ResultActions performCreate(@NonNull final RecipeWriteRequest request) {
        return mockMvc.perform(post("/recipes")
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(request)));
    }

    @SneakyThrows
    private ResultActions performUpdate(@NonNull final UUID recipeId, @NonNull final RecipeWriteRequest request) {
        return mockMvc.perform(put("/recipes/{recipeId}", recipeId)
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(request)));
    }

    @SneakyThrows
    private RecipeDto create(@NonNull final RecipeWriteRequest request) {
        return read(performCreate(request).andExpect(status().isCreated()));
    }

    @SneakyThrows
    private RecipeDto update(@NonNull final UUID recipeId, @NonNull final RecipeWriteRequest request) {
        return read(performUpdate(recipeId, request).andExpect(status().isOk()));
    }

    @SneakyThrows
    private RecipeDto fetch(@NonNull final UUID recipeId) {
        return read(mockMvc.perform(get("/recipes/{recipeId}", recipeId)).andExpect(status().isOk()));
    }

    @SneakyThrows
    private RecipeDto read(@NonNull final ResultActions resultActions) {
        return objectMapper.readValue(resultActions.andReturn().getResponse().getContentAsString(), RecipeDto.class);
    }

    @SneakyThrows
    private List<RecipeDto> list(
        @NonNull final String page,
        @NonNull final String size,
        @NonNull final String search
    ) {
        final var result = mockMvc.perform(get("/recipes")
                .queryParam("page", page)
                .queryParam("size", size)
                .queryParam("search", search))
            .andExpect(status().isOk())
            .andReturn();
        return objectMapper.readValue(
            result.getResponse().getContentAsString(),
            new TypeReference<>() {
            }
        );
    }
}
