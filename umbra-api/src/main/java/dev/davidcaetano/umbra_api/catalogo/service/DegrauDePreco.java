package dev.davidcaetano.umbra_api.catalogo.service;

import java.time.Instant;
import java.util.Objects;

public record DegrauDePreco(Instant instante, Long valorCentavos, Long valorOriginalCentavos) {

    boolean mesmoPreco(DegrauDePreco outro) {
        return Objects.equals(valorCentavos, outro.valorCentavos)
                && Objects.equals(valorOriginalCentavos, outro.valorOriginalCentavos);
    }
}
