package dev.davidcaetano.umbra_api.notificacao.service;

import dev.davidcaetano.umbra_api.comum.IntegrationTestBase;
import dev.davidcaetano.umbra_api.comum.email.EnvioDeEmailDesligado;
import dev.davidcaetano.umbra_api.comum.email.SmtpEnvioDeEmail;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class DespachoDeAvisosDesligadoTest extends IntegrationTestBase {

    @Autowired
    private ApplicationContext contexto;

    @Test
    void naoDeveCriarODespachoNemOSmtpComAsFlagsNoPadrao() {
        assertThat(contexto.getBeanNamesForType(DespachoDeAvisos.class)).isEmpty();
        assertThat(contexto.getBeanNamesForType(SmtpEnvioDeEmail.class)).isEmpty();
        assertThat(contexto.getBeanNamesForType(EnvioDeEmailDesligado.class)).hasSize(1);
    }
}
