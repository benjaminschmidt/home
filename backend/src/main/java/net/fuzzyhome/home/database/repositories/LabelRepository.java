package net.fuzzyhome.home.database.repositories;

import java.util.Optional;
import java.util.UUID;
import net.fuzzyhome.home.database.entities.Label;
import org.jspecify.annotations.NonNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface LabelRepository extends JpaRepository<@NonNull Label, @NonNull UUID> {
    @NonNull
    Optional<Label> findByNameIgnoreCase(@NonNull final String name);

    @Modifying(flushAutomatically = true)
    @Query("""
        DELETE FROM Label l
        WHERE NOT EXISTS (SELECT 1 FROM Recipe r JOIN r.labels used WHERE used.id = l.id)
        """)
    void deleteUnused();
}
