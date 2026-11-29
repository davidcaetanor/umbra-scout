package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.RecursoEmConflitoException;

public class EmailJaConfirmadoException extends RecursoEmConflitoException {

    public EmailJaConfirmadoException() {
        super("O email desta conta já está confirmado.");
    }
}
