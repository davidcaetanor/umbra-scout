package dev.davidcaetano.umbra_api.usuario.dto.request;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.PoliticaDeSenha;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ExclusaoDeContaRequest(
        @NotNull(message = "é obrigatória")
        @Size(max = PoliticaDeSenha.MAXIMO_DE_BYTES, message = "deve ter no máximo 72 caracteres")
        String senhaAtual) {

    @Override
    public String toString() {
        return "ExclusaoDeContaRequest[]";
    }
}
