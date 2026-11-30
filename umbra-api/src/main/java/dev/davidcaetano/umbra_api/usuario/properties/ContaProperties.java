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
        LinkPorEmail confirmacaoDeEmail,

        @Valid @NotNull(message = "umbra.conta.redefinicao-de-senha é obrigatório")
        LinkPorEmail redefinicaoDeSenha,

        @Valid @NotNull(message = "umbra.conta.troca-de-email é obrigatório")
        LinkPorEmail trocaDeEmail,

        @Valid @NotNull(message = "umbra.conta.exclusao-de-conta é obrigatório")
        LinkPorEmail exclusaoDeConta,

        @Valid @NotNull(message = "umbra.conta.limite-por-ip é obrigatório")
        LimitePorIp limitePorIp,

        @NotNull(message = "umbra.conta.retencao-do-registro-de-exclusao é obrigatório")
        Duration retencaoDoRegistroDeExclusao) {

    public record LinkPorEmail(
            @NotNull(message = "a validade do link é obrigatória")
            Duration validade,

            @NotNull(message = "o intervalo entre envios do link é obrigatório")
            Duration intervaloEntreEnvios,

            @Min(value = 1, message = "os envios por dia do link devem ser maior ou igual a 1")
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
            int reenvio,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.pedido-de-link deve ser maior ou igual a 1")
            int pedidoDeLink,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.uso-de-link deve ser maior ou igual a 1")
            int usoDeLink,

            @Min(value = 1, message = "umbra.conta.limite-por-ip.verificacao-de-senha deve ser maior ou igual a 1")
            int verificacaoDeSenha) {
    }
}
