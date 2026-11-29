package dev.davidcaetano.umbra_api.comum.email;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.StandardEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class EmailPropertiesTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withInitializer(contexto -> contexto.getEnvironment().getPropertySources()
                    .remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME))
            .withUserConfiguration(TestConfig.class);

    @EnableConfigurationProperties(EmailProperties.class)
    @Configuration
    static class TestConfig {
    }

    @Test
    void deveAceitarRemetenteEOrigemVaziosComOEnvioDesligado() {
        contextRunner
                .withPropertyValues("umbra.email.habilitado=false", "umbra.email.remetente=", "umbra.email.url-do-front=")
                .run(contexto -> assertThat(contexto).hasNotFailed());
    }

    @Test
    void deveCarregarComOEnvioLigadoEConfiguracaoValida() {
        contextRunner
                .withPropertyValues("umbra.email.habilitado=true", "umbra.email.remetente=avisos@umbra.test",
                        "umbra.email.url-do-front=https://umbra.test:4200")
                .run(contexto -> assertThat(contexto.getBean(EmailProperties.class).urlDoFront())
                        .isEqualTo("https://umbra.test:4200"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "avisos", "avisos@umbra", "a b@umbra.test"})
    void deveFalharComRemetenteInvalidoEOEnvioLigado(String remetente) {
        contextRunner
                .withPropertyValues("umbra.email.habilitado=true", "umbra.email.remetente=" + remetente,
                        "umbra.email.url-do-front=https://umbra.test")
                .run(contexto -> assertThat(contexto).hasFailed().getFailure()
                        .rootCause().hasMessageContaining("umbra.email.remetente"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "umbra.test", "https://umbra.test/", "https://umbra.test/monitoramentos"})
    void deveFalharComOrigemInvalidaEOEnvioLigado(String origem) {
        contextRunner
                .withPropertyValues("umbra.email.habilitado=true", "umbra.email.remetente=avisos@umbra.test",
                        "umbra.email.url-do-front=" + origem)
                .run(contexto -> assertThat(contexto).hasFailed().getFailure()
                        .rootCause().hasMessageContaining("umbra.email.url-do-front"));
    }
}
