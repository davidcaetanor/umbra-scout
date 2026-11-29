package dev.davidcaetano.umbra_api.usuario.service;

import java.util.Objects;

public record ConfirmacaoDeEmailSolicitada(Long usuarioId, String email, String token) {

    public ConfirmacaoDeEmailSolicitada {
        Objects.requireNonNull(usuarioId, "usuarioId é obrigatório");
        Objects.requireNonNull(email, "email é obrigatório");
        Objects.requireNonNull(token, "token é obrigatório");
    }

    @Override
    public String toString() {
        return "ConfirmacaoDeEmailSolicitada[usuarioId=" + usuarioId + "]";
    }
}
