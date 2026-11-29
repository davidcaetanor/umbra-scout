package dev.davidcaetano.umbra_api.comum;

import dev.davidcaetano.umbra_api.usuario.dto.validacao.PoliticaDeSenha;

public final class SenhasDeTeste {

    public static final String VALIDA = "senha-forte-do-teste";
    public static final String NO_MINIMO = "a".repeat(PoliticaDeSenha.MINIMO_DE_CARACTERES);
    public static final String ABAIXO_DO_MINIMO = "a".repeat(PoliticaDeSenha.MINIMO_DE_CARACTERES - 1);

    private SenhasDeTeste() {
    }
}
