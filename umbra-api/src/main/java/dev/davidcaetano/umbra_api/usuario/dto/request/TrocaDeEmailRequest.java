package dev.davidcaetano.umbra_api.usuario.dto.request;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.PoliticaDeSenha;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TrocaDeEmailRequest(
        @NotBlank(message = "é obrigatório")
        @Email(message = "deve ser um email válido")
        @Size(max = 320, message = "deve ter no máximo 320 caracteres")
        String novoEmail,
        @NotNull(message = "é obrigatória")
        @Size(max = PoliticaDeSenha.MAXIMO_DE_BYTES, message = "deve ter no máximo 72 caracteres")
        String senhaAtual) {

    public TrocaDeEmailRequest {
        novoEmail = novoEmail == null ? null : novoEmail.strip();
    }

    @Override
    public String toString() {
        return "TrocaDeEmailRequest[]";
    }
}
