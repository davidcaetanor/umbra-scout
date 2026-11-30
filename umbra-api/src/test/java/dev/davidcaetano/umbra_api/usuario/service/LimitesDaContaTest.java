package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.comum.limite.LimitePorIp;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(OutputCaptureExtension.class)
class LimitesDaContaTest {

    private static final Duration JANELA = Duration.ofHours(1);

    private final LimitesDaConta limites = new LimitesDaConta(new LimitePorIp("cadastro", 2, JANELA),
            new LimitePorIp("confirmacao-de-email", 1, JANELA), new LimitePorIp("reenvio-de-confirmacao", 1, JANELA),
            new LimitePorIp("pedido-de-link", 1, JANELA), new LimitePorIp("uso-de-link", 1, JANELA),
            new LimitePorIp("verificacao-de-senha", 2, JANELA));

    @Test
    void deveRecusarCom429DepoisDoLimiteDoIpERegistrarQualLimiteBateu(CapturedOutput saida) {
        limites.exigirCadastro("203.0.113.7");
        limites.exigirCadastro("203.0.113.7");

        assertThatThrownBy(() -> limites.exigirCadastro("203.0.113.7"))
                .isInstanceOfSatisfying(TentativasDemaisException.class,
                        ex -> assertThat(ex.tentarDeNovoEm()).isEqualTo(JANELA));
        assertThat(saida.getAll()).contains("Limite por IP atingido: limite=cadastro");
    }

    @Test
    void cadaIpECadaLimiteDevemTerOProprioBalde() {
        limites.exigirConfirmacao("203.0.113.7");

        assertThatCode(() -> limites.exigirConfirmacao("203.0.113.8")).doesNotThrowAnyException();
        assertThatCode(() -> limites.exigirReenvio("203.0.113.7")).doesNotThrowAnyException();
        assertThatThrownBy(() -> limites.exigirConfirmacao("203.0.113.7"))
                .isInstanceOf(TentativasDemaisException.class);
        assertThatThrownBy(() -> limites.exigirReenvio("203.0.113.7"))
                .isInstanceOf(TentativasDemaisException.class);
    }

    @Test
    void verificacaoDeSenhaDeveRecusarDepoisDoLimiteComBaldeProprio(CapturedOutput saida) {
        limites.exigirVerificacaoDeSenha("203.0.113.7");
        limites.exigirVerificacaoDeSenha("203.0.113.7");

        assertThatCode(() -> limites.exigirCadastro("203.0.113.7")).doesNotThrowAnyException();
        assertThatThrownBy(() -> limites.exigirVerificacaoDeSenha("203.0.113.7"))
                .isInstanceOf(TentativasDemaisException.class);
        assertThat(saida.getAll()).contains("Limite por IP atingido: limite=verificacao-de-senha");
    }

    @Test
    void enderecosDoMesmoBlocoIpv6DevemDividirOMesmoBalde() {
        limites.exigirConfirmacao("2804:6500:1001:1752::1");

        assertThatThrownBy(() -> limites.exigirConfirmacao("2804:6500:1001:1752::2"))
                .isInstanceOf(TentativasDemaisException.class);
        assertThatCode(() -> limites.exigirConfirmacao("2804:6500:1001:1753::1")).doesNotThrowAnyException();
    }

    @Test
    void pedidoEUsoDeLinkDevemTerBaldesProprios() {
        limites.exigirPedidoDeLink("203.0.113.7");
        limites.exigirUsoDeLink("203.0.113.7");

        assertThatThrownBy(() -> limites.exigirPedidoDeLink("203.0.113.7"))
                .isInstanceOf(TentativasDemaisException.class);
        assertThatThrownBy(() -> limites.exigirUsoDeLink("203.0.113.7"))
                .isInstanceOf(TentativasDemaisException.class);
    }
}
