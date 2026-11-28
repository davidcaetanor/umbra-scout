package dev.davidcaetano.umbra_api.catalogo.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class ChaveDoPublicadorTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Capcom | capcom",
            "CAPCOM CO. LTD | capcom",
            "Capcom Co., Ltd. | capcom",
            "Capcom Japan Inc. | capcom",
            "Capcom Ltd | capcom",
            "KOEI TECMO GAMES CO., LTD. | koei tecmo games",
            "NIS America, Inc. | nis",
            "GungHo Online Entertainment America, Inc. | gungho online entertainment",
            "Konami (EU) | konami",
            "Marvelous Europe | marvelous",
            "Kalypso Media UK. Ltd | kalypso media",
            "Forever Entertainment S. A. | forever entertainment",
            "Forever Entertainment S.A | forever entertainment",
            "Plug-in Digital | plug in digital",
            "Outright Games Limited. | outright games",
            "Warner Bros. Games Inc. | warner bros games",
            "Bandai Namco Entertainment America | bandai namco entertainment",
            "Square Enix Holdings of America | square enix holdings",
            "Sega Corporation | sega",
            "Pokémon Company | pokemon",
            "Ubisoft® | ubisoft",
            "Tom & Jerry Games | tom and jerry games",
            "Kabushiki Kaisha Exemplo Kabushiki Kaisha | kabushiki kaisha exemplo",
            "Sega Ltd Europe | sega",
            "A. B. Games Inc | ab games",
            "A B Soft C D Games | ab soft cd games",
            "Studio X | studio x",
            "Europe Ltd | europe",
            "Inc. | inc",
            "America | america"
    })
    void deveIgnorarFormaJuridicaRegiaoEGrafia(String publicador, String chave) {
        assertThat(ChaveDoPublicador.de(publicador)).isEqualTo(chave);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"  ", "™ ®", "..."})
    void publicadorSemPalavra_naoTemChave(String publicador) {
        assertThat(ChaveDoPublicador.de(publicador)).isNull();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Paradox Interactive | Paradox Games",
            "Koei Tecmo | Koei Tecmo Games",
            "Team17 Digital | Team17"
    })
    void naoDeveJuntarPorPalavraGenerica(String um, String outro) {
        assertThat(ChaveDoPublicador.de(um)).isNotEqualTo(ChaveDoPublicador.de(outro));
    }
}
