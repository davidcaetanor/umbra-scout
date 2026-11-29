package dev.davidcaetano.umbra_api.comum.email;

import jakarta.validation.constraints.AssertTrue;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.regex.Pattern;

@ConfigurationProperties(prefix = "umbra.email")
@Validated
public record EmailProperties(boolean habilitado, String remetente, String urlDoFront) {

    private static final Pattern FORMATO_DO_EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern SO_A_ORIGEM = Pattern.compile("^https?://[A-Za-z0-9.-]+(:[0-9]+)?$");

    @AssertTrue(message = "umbra.email.remetente deve ser um email com o envio ligado")
    public boolean isRemetenteValido() {
        return !habilitado || (remetente != null && FORMATO_DO_EMAIL.matcher(remetente).matches());
    }

    @AssertTrue(message = "umbra.email.url-do-front deve ser só a origem, sem caminho nem barra no fim, com o envio ligado")
    public boolean isUrlDoFrontValida() {
        return !habilitado || (urlDoFront != null && SO_A_ORIGEM.matcher(urlDoFront).matches());
    }
}
