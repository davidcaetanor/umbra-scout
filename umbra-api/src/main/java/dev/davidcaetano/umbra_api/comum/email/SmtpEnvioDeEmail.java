package dev.davidcaetano.umbra_api.comum.email;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

@Component
@ConditionalOnProperty(prefix = "umbra.email", name = "habilitado", havingValue = "true")
public class SmtpEnvioDeEmail implements EnvioDeEmail {

    private static final String NOME_DO_REMETENTE = "Umbra";

    private final JavaMailSender mailSender;
    private final String remetente;

    public SmtpEnvioDeEmail(JavaMailSender mailSender, EmailProperties propriedades) {
        this.mailSender = mailSender;
        this.remetente = propriedades.remetente();
    }

    @Override
    public void enviar(String destinatario, MensagemDeEmail mensagem) {
        MimeMessage email = mailSender.createMimeMessage();
        try {
            MimeMessageHelper montagem = new MimeMessageHelper(email, true, StandardCharsets.UTF_8.name());
            montagem.setFrom(remetente, NOME_DO_REMETENTE);
            montagem.setTo(destinatario);
            montagem.setSubject(mensagem.assunto());
            montagem.setText(mensagem.texto(), mensagem.html());
            for (ImagemEmbutida imagem : mensagem.imagens()) {
                montagem.addInline(imagem.identificador(), imagem.arquivo(), imagem.tipo());
            }
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new FalhaNoEnvioDeEmailException("Email não pôde ser montado", e);
        }
        try {
            mailSender.send(email);
        } catch (MailException e) {
            throw new FalhaNoEnvioDeEmailException("Servidor de email recusou ou não respondeu", e);
        }
    }
}
