package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.comum.email.RetratoDoUmbra;
import dev.davidcaetano.umbra_api.usuario.service.AlteracaoDaConta;
import org.springframework.stereotype.Component;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.util.List;
import java.util.Locale;

// Aviso sem link de ação (NIST SP 800-63B §4.6): um link aqui ensinaria a clicar em email de "alteração na conta".
@Component
public class RedacaoDoAvisoDeConta {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final String MODELO_HTML = "aviso-de-conta.html";
    private static final String MODELO_TEXTO = "aviso-de-conta.txt";
    private static final String RESPONDA = "responda a este email para falarmos com você.";

    private final ITemplateEngine motor;

    public RedacaoDoAvisoDeConta(ITemplateEngine motorDoEmail) {
        this.motor = motorDoEmail;
    }

    public MensagemDeEmail redigir(AlteracaoDaConta alteracao) {
        Texto texto = textoDe(alteracao);
        Context contexto = new Context(PT_BR);
        contexto.setVariable("titulo", texto.titulo());
        contexto.setVariable("resumo", texto.resumo());
        contexto.setVariable("seNaoFoiVoce", texto.seNaoFoiVoce());
        return new MensagemDeEmail(texto.titulo(), motor.process(MODELO_HTML, contexto),
                motor.process(MODELO_TEXTO, contexto), List.of(RetratoDoUmbra.FELIZ));
    }

    private static Texto textoDe(AlteracaoDaConta alteracao) {
        return switch (alteracao) {
            case SENHA_ALTERADA -> new Texto("A senha da sua conta mudou",
                    "A senha da sua conta no Umbra foi alterada e as sessões abertas foram encerradas.",
                    "Se não foi você, use \"Esqueci minha senha\" na tela de entrar e " + RESPONDA);
            case SENHA_DEFINIDA -> new Texto("Sua conta ganhou uma senha",
                    "Sua conta no Umbra agora também entra com email e senha.",
                    "Se não foi você, use \"Esqueci minha senha\" na tela de entrar e " + RESPONDA);
            case EMAIL_ALTERADO -> new Texto("O email da sua conta mudou",
                    "O email da sua conta no Umbra foi trocado e este endereço deixou de receber os avisos.",
                    "Se não foi você, " + RESPONDA);
        };
    }

    private record Texto(String titulo, String resumo, String seNaoFoiVoce) {
    }
}
