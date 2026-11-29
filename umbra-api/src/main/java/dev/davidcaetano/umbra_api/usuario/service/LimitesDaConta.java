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

    @Autowired
    public LimitesDaConta(ContaProperties propriedades) {
        this(new LimitePorIp("cadastro", propriedades.limitePorIp().cadastro(), propriedades.limitePorIp().janela()),
                new LimitePorIp("confirmacao-de-email", propriedades.limitePorIp().confirmacao(),
                        propriedades.limitePorIp().janela()),
                new LimitePorIp("reenvio-de-confirmacao", propriedades.limitePorIp().reenvio(),
                        propriedades.limitePorIp().janela()));
    }

    LimitesDaConta(LimitePorIp cadastro, LimitePorIp confirmacao, LimitePorIp reenvio) {
        this.cadastro = cadastro;
        this.confirmacao = confirmacao;
        this.reenvio = reenvio;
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

    private static void exigir(LimitePorIp limite, String ip) {
        if (!limite.consumir(ip)) {
            log.info("Limite por IP atingido: limite={} ip={}", limite.nome(), SanitizacaoDeLog.paraLog(ip));
            throw new TentativasDemaisException(limite.janela());
        }
    }
}
