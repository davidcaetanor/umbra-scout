package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Component
public class LimiteDeEnvios {

    private static final Duration JANELA_DOS_ENVIOS = Duration.ofDays(1);

    private final TokensDeConta tokens;

    public LimiteDeEnvios(TokensDeConta tokens) {
        this.tokens = tokens;
    }

    public Optional<Duration> esperaAntesDoProximo(Long usuarioId, FinalidadeDoToken finalidade, RegraDeEnvios regra,
                                                   OffsetDateTime agora) {
        List<OffsetDateTime> emitidos = tokens.emitidosDesde(usuarioId, finalidade, agora.minus(JANELA_DOS_ENVIOS));
        if (emitidos.isEmpty()) {
            return Optional.empty();
        }

        Duration desdeOUltimo = Duration.between(emitidos.getLast(), agora);
        if (desdeOUltimo.compareTo(regra.intervaloEntreEnvios()) < 0) {
            return Optional.of(regra.intervaloEntreEnvios().minus(desdeOUltimo));
        }
        if (emitidos.size() >= regra.enviosPorDia()) {
            return Optional.of(Duration.between(agora, emitidos.getFirst().plus(JANELA_DOS_ENVIOS)));
        }
        return Optional.empty();
    }
}
