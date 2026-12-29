package net.fuzzyhome.home.services;

import jakarta.transaction.Transactional;
import java.util.List;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.database.entities.Label;
import net.fuzzyhome.home.database.repositories.LabelRepository;
import org.jspecify.annotations.NonNull;
import org.springframework.stereotype.Service;

@RequiredArgsConstructor
@Service
@Transactional
public class LabelServiceImpl implements LabelService {

    private final LabelRepository labelRepository;

    @NonNull
    @Override
    public List<String> getAllLabels() {
        return labelRepository.findAll()
            .stream()
            .map(Label::getName)
            .sorted(String.CASE_INSENSITIVE_ORDER)
            .toList();
    }
}
