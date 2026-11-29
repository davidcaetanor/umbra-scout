package dev.davidcaetano.umbra_api.usuario.dto.request;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.PoliticaDeSenha;
import dev.davidcaetano.umbra_api.usuario.dto.validacao.SenhaNova;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TrocaDeSenhaRequest(
        @NotNull(message = "é obrigatória")
        @Size(max = PoliticaDeSenha.MAXIMO_DE_BYTES, message = "deve ter no máximo 72 caracteres")
        String senhaAtual,
        @NotNull(message = "é obrigatória")
        @SenhaNova
        @Schema(minLength = PoliticaDeSenha.MINIMO_DE_CARACTERES,
                description = "De 15 caracteres a 72 bytes, sem regra de composição.")
        String novaSenha) {

    @Override
    public String toString() {
        return "TrocaDeSenhaRequest[]";
    }
}
