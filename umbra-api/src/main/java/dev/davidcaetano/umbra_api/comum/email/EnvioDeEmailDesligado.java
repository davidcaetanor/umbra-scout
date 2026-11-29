package dev.davidcaetano.umbra_api.comum.email;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnProperty(prefix = "umbra.email", name = "habilitado", havingValue = "false", matchIfMissing = true)
public class EnvioDeEmailDesligado implements EnvioDeEmail {

    @Override
    public void enviar(String destinatario, MensagemDeEmail mensagem) {
        log.info("Email nao enviado porque o envio esta desligado: assunto={}", mensagem.assunto());
    }
}
