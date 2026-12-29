package net.fuzzyhome.home.rest;

import java.util.List;
import lombok.RequiredArgsConstructor;
import net.fuzzyhome.home.services.LabelService;
import org.jspecify.annotations.NonNull;
import org.openapitools.api.LabelsApi;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class LabelsApiImpl implements LabelsApi {

    private final LabelService labelService;

    @NonNull
    @Override
    public ResponseEntity<@NonNull List<String>> listLabels() {
        return ResponseEntity.status(HttpStatus.OK)
            .body(labelService.getAllLabels());
    }
}
