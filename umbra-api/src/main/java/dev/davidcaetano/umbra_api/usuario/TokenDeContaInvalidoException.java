package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.ParametroInvalidoException;

public class TokenDeContaInvalidoException extends ParametroInvalidoException {

    public TokenDeContaInvalidoException() {
        super("Link inválido ou vencido.");
    }
}
