package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.usuario.service.LinkDaContaSolicitado;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class EnvioDoLinkDaConta {

    private final RedacaoDoLinkDaConta redacao;
    private final EnvioForaDaRequisicao envio;

    public EnvioDoLinkDaConta(RedacaoDoLinkDaConta redacao, EnvioForaDaRequisicao envio) {
        this.redacao = redacao;
        this.envio = envio;
    }

    // Depois do commit, para não mandar link de token que não foi gravado.
    @TransactionalEventListener
    public void enviar(LinkDaContaSolicitado solicitacao) {
        MensagemDeEmail mensagem = redacao.redigir(solicitacao.link(), solicitacao.token());
        envio.enviar(solicitacao.destino(), mensagem, mensagem.assunto(), solicitacao.usuarioId());
    }
}
