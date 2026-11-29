package dev.davidcaetano.umbra_api.usuario.entity;

import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UsuarioEntityTest {


    private static final String EMAIL = "usuario_xanisvaldo@exemplo.com";
    private static final OffsetDateTime AGORA = OffsetDateTime.parse("2026-11-13T12:00:00Z");

    @Test
    void comSenhaDeveNormalizarEmailParaMinusculoSemEspacos() {
        UsuarioEntity usuario = UsuarioEntity.comSenha("  Usuario_Xanisvaldo@Exemplo.COM ", "hash", "Xanisvaldo", AGORA);

        assertThat(usuario.getEmail()).isEqualTo(EMAIL);
        assertThat(usuario.getSenhaHash()).isEqualTo("hash");
        assertThat(usuario.getDiscordId()).isNull();
        assertThat(usuario.getNomeExibicao()).isEqualTo("Xanisvaldo");
        assertThat(usuario.isAtivo()).isTrue();
        assertThat(usuario.getCriadoEm()).isEqualTo(AGORA);
        assertThat(usuario.getAtualizadoEm()).isEqualTo(AGORA);
    }

    @Test
    void comDiscordDeveCriarSemSenha() {
        UsuarioEntity usuario = UsuarioEntity.comDiscord(EMAIL, "123456789", "Xanisvaldo", AGORA);

        assertThat(usuario.getDiscordId()).isEqualTo("123456789");
        assertThat(usuario.getSenhaHash()).isNull();
        assertThat(usuario.getGoogleId()).isNull();
    }

    @Test
    void comGoogleDeveCriarSemSenhaESemDiscord() {
        UsuarioEntity usuario = UsuarioEntity.comGoogle(EMAIL, "108234567890", "Xanisvaldo", AGORA);

        assertThat(usuario.getGoogleId()).isEqualTo("108234567890");
        assertThat(usuario.getSenhaHash()).isNull();
        assertThat(usuario.getDiscordId()).isNull();
    }

    @Test
    void deveRecusarCredencialAusente() {
        assertThatThrownBy(() -> UsuarioEntity.comSenha(EMAIL, null, "Xanisvaldo", AGORA))
                .isInstanceOf(NullPointerException.class)
                .hasMessageContaining("senhaHash");
        assertThatThrownBy(() -> UsuarioEntity.comDiscord(EMAIL, " ", "Xanisvaldo", AGORA))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("discordId");
        assertThatThrownBy(() -> UsuarioEntity.comGoogle(EMAIL, null, "Xanisvaldo", AGORA))
                .isInstanceOf(NullPointerException.class)
                .hasMessageContaining("googleId");
    }

    @Test
    void deveRecusarNomeExibicaoVazio() {
        assertThatThrownBy(() -> UsuarioEntity.comSenha(EMAIL, "hash", "  ", AGORA))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("nomeExibicao");
    }

    @Test
    void deveRecusarEmailAusente() {
        assertThatThrownBy(() -> UsuarioEntity.comSenha(null, "hash", "Xanisvaldo", AGORA))
                .isInstanceOf(NullPointerException.class)
                .hasMessageContaining("email");
    }

    @Test
    void informarCepComRegiaoDeveGuardarOsTresCampos() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);

        usuario.informarCepComRegiao("01310100", "São Paulo", "SP");

        assertThat(usuario.getCep()).isEqualTo("01310100");
        assertThat(usuario.getCidade()).isEqualTo("São Paulo");
        assertThat(usuario.getUf()).isEqualTo("SP");
    }

    @Test
    void informarCepSemRegiaoDeveLimparCidadeEUf() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);
        usuario.informarCepComRegiao("01310100", "São Paulo", "SP");

        usuario.informarCep("99999999");

        assertThat(usuario.getCep()).isEqualTo("99999999");
        assertThat(usuario.getCidade()).isNull();
        assertThat(usuario.getUf()).isNull();
    }

    @Test
    void deveRecusarRegiaoIncompleta() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);

        assertThatThrownBy(() -> usuario.informarCepComRegiao("01310100", null, "SP"))
                .isInstanceOf(NullPointerException.class)
                .hasMessageContaining("cidade");
        assertThatThrownBy(() -> usuario.informarCepComRegiao("01310100", "São Paulo", " "))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("uf");
        assertThatThrownBy(() -> usuario.informarCep(null))
                .isInstanceOf(NullPointerException.class)
                .hasMessageContaining("cep");
    }

    @Test
    void contaPorSenhaDeveNascerSemEmailConfirmadoEAsExternasJaConfirmadas() {
        assertThat(UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA).isEmailConfirmado()).isFalse();
        assertThat(UsuarioEntity.comGoogle(EMAIL, "1", "Xanisvaldo", AGORA).getEmailConfirmadoEm()).isEqualTo(AGORA);
        assertThat(UsuarioEntity.comDiscord(EMAIL, "1", "Xanisvaldo", AGORA).getEmailConfirmadoEm()).isEqualTo(AGORA);
    }

    @Test
    void confirmarEmailDeveManterAPrimeiraConfirmacao() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);

        usuario.confirmarEmail(AGORA.plusHours(1));
        usuario.confirmarEmail(AGORA.plusHours(2));

        assertThat(usuario.getEmailConfirmadoEm()).isEqualTo(AGORA.plusHours(1));
    }

    @Test
    void vincularContaNaoConfirmadaDeveTirarASenhaEMarcarATrocaNoSegundo() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);
        OffsetDateTime vinculoEm = AGORA.plusNanos(750_000_000);

        usuario.vincularGoogle("108234567890", vinculoEm);

        assertThat(usuario.getSenhaHash()).isNull();
        assertThat(usuario.getCredenciaisAlteradasEm()).isEqualTo(AGORA);
        assertThat(usuario.getEmailConfirmadoEm()).isEqualTo(vinculoEm);
    }

    @Test
    void vincularContaConfirmadaDeveManterASenhaEAsSessoes() {
        UsuarioEntity usuario = UsuarioEntity.comSenha(EMAIL, "hash", "Xanisvaldo", AGORA);
        usuario.confirmarEmail(AGORA);

        usuario.vincularDiscord("123456789", AGORA.plusDays(1));

        assertThat(usuario.getSenhaHash()).isEqualTo("hash");
        assertThat(usuario.getCredenciaisAlteradasEm()).isNull();
    }
}
