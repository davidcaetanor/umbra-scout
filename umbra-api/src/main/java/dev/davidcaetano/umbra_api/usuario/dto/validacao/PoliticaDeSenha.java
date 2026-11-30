package dev.davidcaetano.umbra_api.usuario.dto.validacao;

import java.nio.charset.StandardCharsets;

public final class PoliticaDeSenha {

    public static final int MINIMO_DE_CARACTERES = 15;
    public static final int MAXIMO_DE_BYTES = 72;

    private PoliticaDeSenha() {
    }

    public static boolean curtaDemais(String senha) {
        return senha.codePointCount(0, senha.length()) < MINIMO_DE_CARACTERES;
    }

    public static boolean longaDemais(String senha) {
        return senha.getBytes(StandardCharsets.UTF_8).length > MAXIMO_DE_BYTES;
    }
}
