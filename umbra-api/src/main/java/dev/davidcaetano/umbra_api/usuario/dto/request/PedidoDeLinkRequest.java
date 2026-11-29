package dev.davidcaetano.umbra_api.usuario.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PedidoDeLinkRequest(
        @NotBlank(message = "é obrigatório")
        @Email(message = "deve ser um email válido")
        @Size(max = 320, message = "deve ter no máximo 320 caracteres")
        String email) {

    public PedidoDeLinkRequest {
        email = email == null ? null : email.strip();
    }

    @Override
    public String toString() {
        return "PedidoDeLinkRequest[email=***]";
    }
}
