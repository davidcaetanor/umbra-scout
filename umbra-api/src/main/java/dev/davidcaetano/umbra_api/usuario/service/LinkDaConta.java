package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;

public enum LinkDaConta {
    REDEFINICAO_DE_SENHA(FinalidadeDoToken.REDEFINICAO_DE_SENHA),
    DEFINICAO_DE_SENHA(FinalidadeDoToken.REDEFINICAO_DE_SENHA),
    TROCA_DE_EMAIL(FinalidadeDoToken.TROCA_DE_EMAIL),
    EXCLUSAO_DE_CONTA(FinalidadeDoToken.EXCLUSAO_DE_CONTA);

    private final FinalidadeDoToken finalidade;

    LinkDaConta(FinalidadeDoToken finalidade) {
        this.finalidade = finalidade;
    }

    public FinalidadeDoToken finalidade() {
        return finalidade;
    }
}
