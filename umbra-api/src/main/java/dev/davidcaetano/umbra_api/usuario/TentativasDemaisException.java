package dev.davidcaetano.umbra_api.usuario;

import dev.davidcaetano.umbra_api.comum.excecao.LimiteDeTentativasException;

import java.time.Duration;

public class TentativasDemaisException extends LimiteDeTentativasException {

    public TentativasDemaisException(Duration tentarDeNovoEm) {
        super("Muitas tentativas. Aguarde alguns minutos e tente de novo.", tentarDeNovoEm);
    }
}
