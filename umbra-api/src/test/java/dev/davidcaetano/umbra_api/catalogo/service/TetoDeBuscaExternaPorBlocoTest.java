package dev.davidcaetano.umbra_api.catalogo.service;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class TetoDeBuscaExternaPorBlocoTest {

    private final TetoDeBuscaExterna teto = new TetoDeBuscaExterna(100, 1, Duration.ofMinutes(5));

    @Test
    void trocarDeEnderecoDentroDoMesmoBlocoIpv6NaoDeveRenovarOTeto() {
        assertThat(teto.consumir("2804:6500:1001:1752::1")).isEmpty();

        assertThat(teto.consumir("2804:6500:1001:1752::99")).contains(TetoAtingido.POR_IP);
        assertThat(teto.consumir("2804:6500:1001:1753::1")).isEmpty();
    }
}
