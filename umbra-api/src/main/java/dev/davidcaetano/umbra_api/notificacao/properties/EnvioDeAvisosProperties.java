package dev.davidcaetano.umbra_api.notificacao.properties;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

@ConfigurationProperties(prefix = "umbra.notificacao.envio")
@Validated
public record EnvioDeAvisosProperties(
        @Positive(message = "umbra.notificacao.envio.teto-diario-por-usuario deve ser positivo")
        int tetoDiarioPorUsuario,

        @Positive(message = "umbra.notificacao.envio.itens-por-email deve ser positivo")
        int itensPorEmail,

        @Positive(message = "umbra.notificacao.envio.tentativas deve ser positivo")
        int tentativas,

        @NotNull(message = "umbra.notificacao.envio.validade-do-pendente é obrigatório")
        Duration validadeDoPendente) {
}
