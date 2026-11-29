package dev.davidcaetano.umbra_api.notificacao.email;

import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EnvioDeAvisosConfigTest {

    @Test
    void deveRecusarOEnvioDeAvisosComOEmailDesligado() {
        assertThatThrownBy(() -> new EnvioDeAvisosConfig(new EmailProperties(false, null, null)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("umbra.email.habilitado");
    }

    @Test
    void deveAceitarOEnvioDeAvisosComOEmailLigado() {
        assertThatCode(() -> new EnvioDeAvisosConfig(new EmailProperties(true, "avisos@umbra.test", "https://umbra.test")))
                .doesNotThrowAnyException();
    }
}
