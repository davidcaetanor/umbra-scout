package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.comum.email.RetratoDoUmbra;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.service.LinkDaConta;
import org.springframework.stereotype.Component;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.time.Duration;
import java.util.List;
import java.util.Locale;

@Component
public class RedacaoDoLinkDaConta {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final String MODELO_HTML = "link-da-conta.html";
    private static final String MODELO_TEXTO = "link-da-conta.txt";

    private final ITemplateEngine motor;
    private final String urlDoFront;
    private final ContaProperties conta;

    public RedacaoDoLinkDaConta(ITemplateEngine motorDoEmail, EmailProperties email, ContaProperties conta) {
        this.motor = motorDoEmail;
        this.urlDoFront = email.urlDoFront();
        this.conta = conta;
    }

    // O token vai no fragmento: o navegador não o envia ao servidor, então não aparece em log de acesso nem em Referer.
    public MensagemDeEmail redigir(LinkDaConta link, String token) {
        Texto texto = textoDe(link);
        Context contexto = new Context(PT_BR);
        contexto.setVariable("titulo", texto.titulo());
        contexto.setVariable("resumo", texto.resumo());
        contexto.setVariable("botao", texto.botao());
        contexto.setVariable("seNaoFoiVoce", texto.seNaoFoiVoce());
        contexto.setVariable("link", urlDoFront + texto.caminho() + "#token=" + token);
        contexto.setVariable("validade", RedacaoDoEmailDeConfirmacao.porExtenso(validadeDe(link)));
        return new MensagemDeEmail(texto.titulo(), motor.process(MODELO_HTML, contexto),
                motor.process(MODELO_TEXTO, contexto), List.of(RetratoDoUmbra.FELIZ));
    }

    private Duration validadeDe(LinkDaConta link) {
        return switch (link) {
            case REDEFINICAO_DE_SENHA, DEFINICAO_DE_SENHA -> conta.redefinicaoDeSenha().validade();
            case TROCA_DE_EMAIL -> conta.trocaDeEmail().validade();
            case EXCLUSAO_DE_CONTA -> conta.exclusaoDeConta().validade();
        };
    }

    private static Texto textoDe(LinkDaConta link) {
        return switch (link) {
            case REDEFINICAO_DE_SENHA -> new Texto("Redefina sua senha no Umbra",
                    "Recebemos um pedido para trocar a senha da sua conta.", "Criar senha nova",
                    "/redefinir-senha", "Se não foi você, ignore este email: a senha atual continua valendo.");
            case DEFINICAO_DE_SENHA -> new Texto("Crie uma senha no Umbra",
                    "Com uma senha, sua conta também entra com email e senha, além do Discord ou do Google.",
                    "Criar senha", "/redefinir-senha", "Se não foi você, ignore este email.");
            case TROCA_DE_EMAIL -> new Texto("Confirme o novo email da sua conta no Umbra",
                    "Este endereço foi indicado como o novo email de uma conta no Umbra.", "Confirmar novo email",
                    "/confirmar-troca-de-email", "Se não foi você, ignore este email: nada muda sem o clique.");
            case EXCLUSAO_DE_CONTA -> new Texto("Confirme a exclusão da sua conta no Umbra",
                    "A conta, o CEP e os monitoramentos serão apagados. Não dá para desfazer.", "Excluir minha conta",
                    "/confirmar-exclusao", "Se não foi você, ignore este email: a conta continua como está.");
        };
    }

    private record Texto(String titulo, String resumo, String botao, String caminho, String seNaoFoiVoce) {
    }
}
