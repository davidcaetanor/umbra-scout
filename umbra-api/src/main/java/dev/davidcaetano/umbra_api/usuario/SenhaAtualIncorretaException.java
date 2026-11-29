package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.CampoRecusadoException;

public class SenhaAtualIncorretaException extends CampoRecusadoException {

    public SenhaAtualIncorretaException() {
        super("senhaAtual", "não confere com a senha da conta");
    }
}
