package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.comum.email.RetratoDoUmbra;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import org.springframework.stereotype.Component;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.time.Duration;
import java.util.List;
import java.util.Locale;

@Component
public class RedacaoDoEmailDeConfirmacao {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final String ASSUNTO = "Confirme seu email no Umbra";
    private static final String MODELO_HTML = "confirmacao-de-email.html";
    private static final String MODELO_TEXTO = "confirmacao-de-email.txt";

    private final ITemplateEngine motor;
    private final String urlDoFront;
    private final String validade;

    public RedacaoDoEmailDeConfirmacao(ITemplateEngine motorDoEmail, EmailProperties email,
                                       ContaProperties conta) {
        this.motor = motorDoEmail;
        this.urlDoFront = email.urlDoFront();
        this.validade = porExtenso(conta.confirmacaoDeEmail().validade());
    }

    // O token vai no fragmento: o navegador não o envia ao servidor, então não aparece em log de acesso nem em Referer.
    public MensagemDeEmail redigir(String token) {
        Context contexto = new Context(PT_BR);
        contexto.setVariable("link", urlDoFront + "/confirmar-email#token=" + token);
        contexto.setVariable("validade", validade);
        return new MensagemDeEmail(ASSUNTO, motor.process(MODELO_HTML, contexto),
                motor.process(MODELO_TEXTO, contexto), List.of(RetratoDoUmbra.FELIZ));
    }

    static String porExtenso(Duration validade) {
        long horas = validade.toHours();
        if (horas >= 1 && validade.equals(Duration.ofHours(horas))) {
            return horas == 1 ? "1 hora" : horas + " horas";
        }
        long minutos = Math.max(1, validade.toMinutes());
        return minutos == 1 ? "1 minuto" : minutos + " minutos";
    }
}
