package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.CampoRecusadoException;

public class NovoEmailIgualAoAtualException extends CampoRecusadoException {

    public NovoEmailIgualAoAtualException() {
        super("novoEmail", "é o email atual da conta");
    }
}
