package dev.davidcaetano.umbra_api.comum.limite;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class ChaveDeIpTest {

    @Test
    void enderecosDoMesmoBlocoIpv6DevemTerAMesmaChave() {
        assertThat(ChaveDeIp.de("2804:6500:1001:1752::1000"))
                .isEqualTo(ChaveDeIp.de("2804:6500:1001:1752:abcd:ef01:2345:6789"))
                .isEqualTo("2804650010011752::/64");
    }

    @Test
    void blocosIpv6DiferentesDevemTerChavesDiferentes() {
        assertThat(ChaveDeIp.de("2804:6500:1001:1752::1"))
                .isNotEqualTo(ChaveDeIp.de("2804:6500:1001:1753::1"));
    }

    @ParameterizedTest
    @CsvSource({
            "203.0.113.7, 203.0.113.7",
            "::ffff:203.0.113.7, 203.0.113.7",
            "nao-e-ip, nao-e-ip"
    })
    void ipv4ContinuaPorEnderecoEValorQueNaoEIpPassaIgual(String ip, String chave) {
        assertThat(ChaveDeIp.de(ip)).isEqualTo(chave);
    }
}
