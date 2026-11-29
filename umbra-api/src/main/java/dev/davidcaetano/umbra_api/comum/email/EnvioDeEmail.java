package dev.davidcaetano.umbra_api.comum.email;

public interface EnvioDeEmail {

    void enviar(String destinatario, MensagemDeEmail mensagem);
}
