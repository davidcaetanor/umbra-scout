package dev.davidcaetano.umbra_api.usuario.properties;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

@ConfigurationProperties(prefix = "umbra.conta")
@Validated
public record ContaProperties(
        @Valid @NotNull(message = "umbra.conta.confirmacao-de-email é obrigatório")
        ConfirmacaoDeEmail confirmacaoDeEmail,

        @Valid @NotNull(message = "umbra.conta.limite-por-ip é obrigatório")
        LimitePorIp limitePorIp) {

    public record ConfirmacaoDeEmail(
            @NotNull(message = "umbra.conta.confirmacao-de-email.validade é obrigatório")
            Duration validade,

            @NotNull(message = "umbra.conta.confirmacao-de-email.intervalo-entre-envios é obrigatório")
            Duration intervaloEntreEnvios,

            @Min(value = 1, message = "umbra.conta.confirmacao-de-email.envios-por-dia deve ser maior ou igual a 1")
            int enviosPorDia) {
    }

    public record LimitePorIp(
            @NotNull(message = "umbra.conta.limite-por-ip.janela é obrigatório")
            Duration janela,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.cadastro deve ser maior ou igual a 1")
            int cadastro,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.confirmacao deve ser maior ou igual a 1")
            int confirmacao,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.reenvio deve ser maior ou igual a 1")
            int reenvio) {
    }
}
