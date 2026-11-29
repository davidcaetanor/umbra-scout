package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.RecursoEmConflitoException;

public class ContaSemSenhaException extends RecursoEmConflitoException {

    public ContaSemSenhaException() {
        super("Esta conta ainda não tem senha.");
    }
}
