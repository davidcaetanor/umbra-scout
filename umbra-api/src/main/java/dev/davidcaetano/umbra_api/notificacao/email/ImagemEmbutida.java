package dev.davidcaetano.umbra_api.notificacao.email;

import org.springframework.core.io.Resource;

import java.util.Objects;

public record ImagemEmbutida(String identificador, Resource arquivo, String tipo) {

    public ImagemEmbutida {
        Objects.requireNonNull(identificador, "identificador é obrigatório");
        Objects.requireNonNull(arquivo, "arquivo é obrigatório");
        Objects.requireNonNull(tipo, "tipo é obrigatório");
    }
}
