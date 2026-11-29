package dev.davidcaetano.umbra_api.usuario.dto.request;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.PoliticaDeSenha;
import dev.davidcaetano.umbra_api.usuario.dto.validacao.SenhaNova;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RedefinicaoDeSenhaRequest(
        @NotBlank(message = "token é obrigatório")
        @Size(max = 64, message = "token deve ter no máximo 64 caracteres")
        String token,
        @NotNull(message = "é obrigatória")
        @SenhaNova
        @Schema(minLength = PoliticaDeSenha.MINIMO_DE_CARACTERES,
                description = "De 15 caracteres a 72 bytes, sem regra de composição.")
        String novaSenha) {

    @Override
    public String toString() {
        return "RedefinicaoDeSenhaRequest[token=***]";
    }
}
