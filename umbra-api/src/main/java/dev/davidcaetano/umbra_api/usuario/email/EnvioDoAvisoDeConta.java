package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.usuario.service.ContaAlterada;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class EnvioDoAvisoDeConta {

    private final RedacaoDoAvisoDeConta redacao;
    private final EnvioForaDaRequisicao envio;

    public EnvioDoAvisoDeConta(RedacaoDoAvisoDeConta redacao, EnvioForaDaRequisicao envio) {
        this.redacao = redacao;
        this.envio = envio;
    }

    @TransactionalEventListener
    public void avisar(ContaAlterada alteracao) {
        MensagemDeEmail mensagem = redacao.redigir(alteracao.alteracao());
        envio.enviar(alteracao.emailAvisado(), mensagem, mensagem.assunto(), alteracao.usuarioId());
    }
}
