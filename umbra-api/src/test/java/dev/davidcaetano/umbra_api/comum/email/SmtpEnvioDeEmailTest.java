package dev.davidcaetano.umbra_api.comum.email;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.List;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SmtpEnvioDeEmailTest {

    private static final MensagemDeEmail MENSAGEM = new MensagemDeEmail("Assunto", "<p>corpo</p>", "corpo", List.of());

    @Test
    void deveTraduzirAFalhaDoServidorParaAExcecaoDoEnvio() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("recusado")).when(mailSender).send(any(MimeMessage.class));
        SmtpEnvioDeEmail envio = new SmtpEnvioDeEmail(mailSender,
                new EmailProperties(true, "avisos@umbra.test", "https://umbra.test"));

        assertThatThrownBy(() -> envio.enviar("pessoa@umbra.test", MENSAGEM))
                .isInstanceOf(FalhaNoEnvioDeEmailException.class)
                .hasCauseInstanceOf(MailSendException.class);
    }
}
