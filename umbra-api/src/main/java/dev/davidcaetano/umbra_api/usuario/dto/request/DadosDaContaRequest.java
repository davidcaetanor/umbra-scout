package dev.davidcaetano.umbra_api.usuario.dto.request;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.NormalizacaoDeCep;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DadosDaContaRequest(
        @NotBlank(message = "é obrigatório")
        @Size(max = 60, message = "deve ter no máximo 60 caracteres")
        String nomeExibicao,
        @Schema(nullable = true, description = "Ausente, nulo ou vazio remove o CEP, a cidade e a UF.")
        @Pattern(regexp = "[0-9]{8}", message = "deve ter 8 dígitos")
        String cep) {

    public DadosDaContaRequest {
        nomeExibicao = nomeExibicao == null ? null : nomeExibicao.strip();
        cep = NormalizacaoDeCep.normalizar(cep);
    }

    @Override
    public String toString() {
        return "DadosDaContaRequest[nomeExibicao=%s]".formatted(nomeExibicao);
    }
}
