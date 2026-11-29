package dev.davidcaetano.umbra_api.comum.excecao;

import java.time.Duration;
import java.util.Objects;

public abstract class LimiteDeTentativasException extends RuntimeException {

    private final Duration tentarDeNovoEm;

    protected LimiteDeTentativasException(String detalhe, Duration tentarDeNovoEm) {
        super(detalhe);
        this.tentarDeNovoEm = Objects.requireNonNull(tentarDeNovoEm, "tentarDeNovoEm é obrigatório");
    }

    public Duration tentarDeNovoEm() {
        return tentarDeNovoEm;
    }
}
