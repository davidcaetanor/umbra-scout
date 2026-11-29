package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.repository.TokenDeContaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class TokensDeContaTest {

    private static final OffsetDateTime AGORA = OffsetDateTime.parse("2026-11-29T12:00:00Z");

    private final TokenDeContaRepository repositorio = mock(TokenDeContaRepository.class);
    private final TokensDeConta tokens = new TokensDeConta(repositorio);

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "curto", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
            "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+"})
    void tokenForaDoFormatoNaoDeveChegarAoBanco(String token) {
        assertThat(tokens.consumir(token, FinalidadeDoToken.CONFIRMACAO_DE_EMAIL, AGORA)).isEmpty();

        verifyNoInteractions(repositorio);
    }

    @Test
    void hashDeveSerSha256EmHexadecimalMinusculo() {
        assertThat(TokensDeConta.hash("abc"))
                .isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }
}
