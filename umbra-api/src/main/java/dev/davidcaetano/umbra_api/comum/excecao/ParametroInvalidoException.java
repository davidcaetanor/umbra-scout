package dev.davidcaetano.umbra_api.comum.excecao;

public abstract class ParametroInvalidoException extends RuntimeException {

    protected ParametroInvalidoException(String detalhe) {
        super(detalhe);
    }
}
