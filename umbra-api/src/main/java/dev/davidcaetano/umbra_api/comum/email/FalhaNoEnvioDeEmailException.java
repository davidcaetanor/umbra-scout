package dev.davidcaetano.umbra_api.comum.email;

public class FalhaNoEnvioDeEmailException extends RuntimeException {

    public FalhaNoEnvioDeEmailException(String mensagem, Throwable causa) {
        super(mensagem, causa);
    }
}
