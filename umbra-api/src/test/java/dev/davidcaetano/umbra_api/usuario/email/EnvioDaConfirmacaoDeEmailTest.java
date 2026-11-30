package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.EmailConfig;
import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import dev.davidcaetano.umbra_api.comum.email.FalhaNoEnvioDeEmailException;
import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.service.ConfirmacaoDeEmailSolicitada;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(OutputCaptureExtension.class)
class EnvioDaConfirmacaoDeEmailTest {

    private static final ContaProperties.LinkPorEmail LINK_SEM_USO =
            new ContaProperties.LinkPorEmail(Duration.ofMinutes(30), Duration.ofMinutes(1), 5);

    private static final String TOKEN = "Tq3vVv0f2mJqk9cX8b7Zq1W4e5R6t7Y8u9I0o1P2a3S";
    private static final ConfirmacaoDeEmailSolicitada SOLICITACAO =
            new ConfirmacaoDeEmailSolicitada(7L, "pessoa@umbra.test", TOKEN);

    private final RedacaoDoEmailDeConfirmacao redacao = new RedacaoDoEmailDeConfirmacao(
            new EmailConfig().motorDoEmail(), new EmailProperties(true, "avisos@umbra.test", "https://umbra.test"),
            new ContaProperties(new ContaProperties.LinkPorEmail(Duration.ofHours(24), Duration.ofMinutes(1), 5),
                    LINK_SEM_USO, LINK_SEM_USO, LINK_SEM_USO,
                    new ContaProperties.LimitePorIp(Duration.ofHours(1), 1, 1, 1, 1, 1, 1), Duration.ofDays(8)));

    @Test
    void deveMandarOLinkComOTokenNoFragmentoParaOEmailDaConta(CapturedOutput saida) {
        List<String> destinatarios = new ArrayList<>();
        List<MensagemDeEmail> mensagens = new ArrayList<>();
        EnvioDaConfirmacaoDeEmail envio = new EnvioDaConfirmacaoDeEmail(redacao, (destinatario, mensagem) -> {
            destinatarios.add(destinatario);
            mensagens.add(mensagem);
        }, Runnable::run);

        envio.enviar(SOLICITACAO);

        assertThat(destinatarios).containsExactly("pessoa@umbra.test");
        assertThat(mensagens.getFirst().texto())
                .contains("https://umbra.test/confirmar-email#token=" + TOKEN)
                .contains("24 horas");
        assertThat(mensagens.getFirst().html()).contains("https://umbra.test/confirmar-email#token=" + TOKEN);
        assertThat(saida.getAll()).contains("Email de confirmacao enviado: usuarioId=7").doesNotContain(TOKEN);
    }

    @Test
    void falhaDoSmtpDeveFicarNoLogSemOTokenESemDerrubarQuemPediu(CapturedOutput saida) {
        EnvioDaConfirmacaoDeEmail envio = new EnvioDaConfirmacaoDeEmail(redacao, (destinatario, mensagem) -> {
            throw new FalhaNoEnvioDeEmailException("recusado", new IllegalStateException("smtp fora"));
        }, Runnable::run);

        envio.enviar(SOLICITACAO);

        assertThat(saida.getAll()).contains("Email de confirmacao falhou: usuarioId=7 causa=IllegalStateException")
                .doesNotContain(TOKEN);
    }

    @Test
    void solicitacaoNaoDeveExporOTokenNoToString() {
        assertThat(SOLICITACAO.toString()).doesNotContain(TOKEN).contains("usuarioId=7");
    }

    @Test
    void validadeDeveSairPorExtenso() {
        assertThat(RedacaoDoEmailDeConfirmacao.porExtenso(Duration.ofHours(1))).isEqualTo("1 hora");
        assertThat(RedacaoDoEmailDeConfirmacao.porExtenso(Duration.ofHours(24))).isEqualTo("24 horas");
        assertThat(RedacaoDoEmailDeConfirmacao.porExtenso(Duration.ofMinutes(90))).isEqualTo("90 minutos");
        assertThat(RedacaoDoEmailDeConfirmacao.porExtenso(Duration.ofSeconds(30))).isEqualTo("1 minuto");
    }
}
