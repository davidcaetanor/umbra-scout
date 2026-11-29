package dev.davidcaetano.umbra_api.comum.email;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templatemode.TemplateMode;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;

import java.nio.charset.StandardCharsets;
import java.util.Set;

@Configuration
@EnableConfigurationProperties(EmailProperties.class)
public class EmailConfig {

    @Bean
    public SpringTemplateEngine motorDoEmail() {
        SpringTemplateEngine motor = new SpringTemplateEngine();
        motor.addTemplateResolver(modelos("*.html", TemplateMode.HTML, 1));
        motor.addTemplateResolver(modelos("*.txt", TemplateMode.TEXT, 2));
        motor.setEnableSpringELCompiler(true);
        return motor;
    }

    private static ClassLoaderTemplateResolver modelos(String padrao, TemplateMode modo, int ordem) {
        ClassLoaderTemplateResolver modelos = new ClassLoaderTemplateResolver();
        modelos.setPrefix("templates/email/");
        modelos.setResolvablePatterns(Set.of(padrao));
        modelos.setTemplateMode(modo);
        modelos.setOrder(ordem);
        modelos.setCharacterEncoding(StandardCharsets.UTF_8.name());
        modelos.setCacheable(true);
        return modelos;
    }
}
