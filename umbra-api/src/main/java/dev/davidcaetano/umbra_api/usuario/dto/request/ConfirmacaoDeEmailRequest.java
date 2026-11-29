package dev.davidcaetano.umbra_api.usuario.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConfirmacaoDeEmailRequest(
        @NotBlank(message = "token é obrigatório")
        @Size(max = 64, message = "token deve ter no máximo 64 caracteres")
        String token) {

    @Override
    public String toString() {
        return "ConfirmacaoDeEmailRequest[token=***]";
    }
}
