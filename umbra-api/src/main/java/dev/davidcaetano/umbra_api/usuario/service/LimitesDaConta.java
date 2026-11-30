package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.comum.limite.LimitePorIp;
import dev.davidcaetano.umbra_api.comum.log.SanitizacaoDeLog;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class LimitesDaConta {

    private final LimitePorIp cadastro;
    private final LimitePorIp confirmacao;
    private final LimitePorIp reenvio;
    private final LimitePorIp pedidoDeLink;
    private final LimitePorIp usoDeLink;
    private final LimitePorIp verificacaoDeSenha;

    @Autowired
    public LimitesDaConta(ContaProperties propriedades) {
        this(new LimitePorIp("cadastro", propriedades.limitePorIp().cadastro(), propriedades.limitePorIp().janela()),
                new LimitePorIp("confirmacao-de-email", propriedades.limitePorIp().confirmacao(),
                        propriedades.limitePorIp().janela()),
                new LimitePorIp("reenvio-de-confirmacao", propriedades.limitePorIp().reenvio(),
                        propriedades.limitePorIp().janela()),
                new LimitePorIp("pedido-de-link", propriedades.limitePorIp().pedidoDeLink(),
                        propriedades.limitePorIp().janela()),
                new LimitePorIp("uso-de-link", propriedades.limitePorIp().usoDeLink(),
                        propriedades.limitePorIp().janela()),
                new LimitePorIp("verificacao-de-senha", propriedades.limitePorIp().verificacaoDeSenha(),
                        propriedades.limitePorIp().janela()));
    }

    LimitesDaConta(LimitePorIp cadastro, LimitePorIp confirmacao, LimitePorIp reenvio, LimitePorIp pedidoDeLink,
                   LimitePorIp usoDeLink, LimitePorIp verificacaoDeSenha) {
        this.cadastro = cadastro;
        this.confirmacao = confirmacao;
        this.reenvio = reenvio;
        this.pedidoDeLink = pedidoDeLink;
        this.usoDeLink = usoDeLink;
        this.verificacaoDeSenha = verificacaoDeSenha;
    }

    public void exigirCadastro(String ip) {
        exigir(cadastro, ip);
    }

    public void exigirConfirmacao(String ip) {
        exigir(confirmacao, ip);
    }

    public void exigirReenvio(String ip) {
        exigir(reenvio, ip);
    }

    public void exigirPedidoDeLink(String ip) {
        exigir(pedidoDeLink, ip);
    }

    public void exigirUsoDeLink(String ip) {
        exigir(usoDeLink, ip);
    }

    public void exigirVerificacaoDeSenha(String ip) {
        exigir(verificacaoDeSenha, ip);
    }

    private static void exigir(LimitePorIp limite, String ip) {
        if (!limite.consumir(ip)) {
            log.info("Limite por IP atingido: limite={} ip={}", limite.nome(), SanitizacaoDeLog.paraLog(ip));
            throw new TentativasDemaisException(limite.janela());
        }
    }
}
