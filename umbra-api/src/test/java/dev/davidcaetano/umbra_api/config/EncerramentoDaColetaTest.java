package dev.davidcaetano.umbra_api.config;

import dev.davidcaetano.umbra_api.coleta.ColetaScheduler;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.context.LifecycleAutoConfiguration;
import org.springframework.boot.autoconfigure.context.LifecycleProperties;
import org.springframework.boot.autoconfigure.task.TaskSchedulingAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class EncerramentoDaColetaTest {

    private static final Duration DURACAO_DA_RODADA = Duration.ofMillis(500);

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withInitializer(contexto -> {
                MutablePropertySources fontes = contexto.getEnvironment().getPropertySources();
                fontes.remove(StandardEnvironment.SYSTEM_PROPERTIES_PROPERTY_SOURCE_NAME);
                fontes.remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
            })
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withConfiguration(AutoConfigurations.of(LifecycleAutoConfiguration.class, TaskSchedulingAutoConfiguration.class))
            .withBean(ColetaScheduler.class, () -> mock(ColetaScheduler.class))
            .withUserConfiguration(AgendamentoColetaConfig.class)
            .withPropertyValues("umbra.coleta.habilitada=true");

    @Test
    void prazoDaFaseDeParadaDeveVirDoApplicationYaml() {
        contextRunner.run(context -> assertThat(context.getBean(LifecycleProperties.class).getTimeoutPerShutdownPhase())
                .isEqualTo(Duration.ofSeconds(90)));
    }

    @Test
    void encerramentoDeveEsperarARodadaDentroDoPrazo() {
        Rodada rodada = encerrarDuranteUmaRodada(contextRunner);

        assertThat(rodada.interrompida).isFalse();
        assertThat(rodada.terminou).isTrue();
    }

    @Test
    void encerramentoDeveInterromperARodadaQuePassaDoPrazo() {
        Rodada rodada = encerrarDuranteUmaRodada(
                contextRunner.withPropertyValues("spring.lifecycle.timeout-per-shutdown-phase=100ms"));

        assertThat(rodada.terminou).isFalse();
        assertThat(rodada.interrompida).isTrue();
    }

    private static Rodada encerrarDuranteUmaRodada(ApplicationContextRunner runner) {
        Rodada rodada = new Rodada();
        runner.run(context -> {
            context.getBean(ThreadPoolTaskScheduler.class).schedule(rodada::executar, Instant.now());
            assertThat(rodada.comecou.await(5, TimeUnit.SECONDS)).isTrue();
        });
        return rodada;
    }

    private static final class Rodada {

        private final CountDownLatch comecou = new CountDownLatch(1);
        private final AtomicBoolean terminou = new AtomicBoolean();
        private final AtomicBoolean interrompida = new AtomicBoolean();

        private void executar() {
            comecou.countDown();
            try {
                Thread.sleep(DURACAO_DA_RODADA);
                terminou.set(true);
            } catch (InterruptedException e) {
                interrompida.set(true);
                Thread.currentThread().interrupt();
            }
        }
    }
}
