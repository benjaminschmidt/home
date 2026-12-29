package net.fuzzyhome.home.services;

import java.util.List;
import org.jspecify.annotations.NonNull;

public interface LabelService {
    @NonNull
    List<String> getAllLabels();
}
