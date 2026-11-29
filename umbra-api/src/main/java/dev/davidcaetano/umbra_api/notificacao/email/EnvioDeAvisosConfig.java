package dev.davidcaetano.umbra_api.notificacao.email;

import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import dev.davidcaetano.umbra_api.notificacao.SelecaoDoLote;
import dev.davidcaetano.umbra_api.notificacao.properties.EnvioDeAvisosProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableScheduling
@EnableConfigurationProperties(EnvioDeAvisosProperties.class)
@ConditionalOnProperty(prefix = "umbra.notificacao", name = "envio-habilitado", havingValue = "true")
public class EnvioDeAvisosConfig {

    public EnvioDeAvisosConfig(EmailProperties email) {
        if (!email.habilitado()) {
            throw new IllegalStateException("umbra.notificacao.envio-habilitado exige umbra.email.habilitado");
        }
    }

    @Bean
    public SelecaoDoLote selecaoDoLote(EnvioDeAvisosProperties propriedades) {
        return new SelecaoDoLote(propriedades.itensPorEmail());
    }
}
