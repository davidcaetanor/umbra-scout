package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.RecursoEmConflitoException;

public class ContaJaTemSenhaException extends RecursoEmConflitoException {

    public ContaJaTemSenhaException() {
        super("Esta conta já tem senha; use a troca de senha.");
    }
}
