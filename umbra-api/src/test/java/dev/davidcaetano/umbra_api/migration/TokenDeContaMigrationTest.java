package dev.davidcaetano.umbra_api.migration;

import dev.davidcaetano.umbra_api.comum.IntegrationTestBase;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace;
import org.springframework.boot.jdbc.test.autoconfigure.JdbcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@JdbcTest
@AutoConfigureTestDatabase(replace = Replace.NONE)
class TokenDeContaMigrationTest extends IntegrationTestBase {

    private static final String HASH = "a".repeat(64);

    @Autowired
    private JdbcTemplate jdbc;

    private Long usuario;

    @BeforeEach
    void inserirUsuario() {
        usuario = jdbc.queryForObject("""
                INSERT INTO usuario (email, senha_hash, nome_exibicao) VALUES ('token@umbra.dev', 'hash', 'Pessoa')
                RETURNING id
                """, Long.class);
    }

    @Test
    void contaNovaPorSenhaDeveNascerSemEmailConfirmadoESemTrocaDeCredencial() {
        assertThat(jdbc.queryForMap("SELECT email_confirmado_em, credenciais_alteradas_em FROM usuario WHERE id = ?",
                usuario)).containsEntry("email_confirmado_em", null).containsEntry("credenciais_alteradas_em", null);
    }

    @Test
    void deveRecusarFinalidadeDesconhecida() {
        assertThatThrownBy(() -> inserirToken("REDEFINICAO_SEM_MIGRATION", HASH, "interval '1 hour'"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("ck_token_conta_finalidade");
    }

    @ParameterizedTest
    @EnumSource(FinalidadeDoToken.class)
    void deveAceitarCadaFinalidadeDoEnum(FinalidadeDoToken finalidade) {
        inserirToken(finalidade.name(), HASH, "interval '1 hour'");

        assertThat(jdbc.queryForObject("SELECT finalidade FROM token_de_conta", String.class))
                .isEqualTo(finalidade.name());
    }

    @Test
    void deveRecusarHashForaDoFormatoSha256() {
        assertThatThrownBy(() -> inserirToken("CONFIRMACAO_DE_EMAIL", "token-em-claro", "interval '1 hour'"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("ck_token_conta_hash");
    }

    @Test
    void deveRecusarPrazoQueNaoPassaDaCriacao() {
        assertThatThrownBy(() -> inserirToken("CONFIRMACAO_DE_EMAIL", HASH, "interval '0 hour'"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("ck_token_conta_prazo");
    }

    @Test
    void deveRecusarOMesmoHashDuasVezes() {
        inserirToken("CONFIRMACAO_DE_EMAIL", HASH, "interval '1 hour'");

        assertThatThrownBy(() -> inserirToken("CONFIRMACAO_DE_EMAIL", HASH, "interval '1 hour'"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("uq_token_conta_hash");
    }

    @Test
    void deveApagarOsTokensQuandoAContaForApagada() {
        inserirToken("CONFIRMACAO_DE_EMAIL", HASH, "interval '1 hour'");

        jdbc.update("DELETE FROM usuario WHERE id = ?", usuario);

        assertThat(jdbc.queryForObject("SELECT count(*) FROM token_de_conta WHERE usuario_id = ?", Long.class,
                usuario)).isZero();
    }

    private void inserirToken(String finalidade, String hash, String validade) {
        jdbc.update("""
                INSERT INTO token_de_conta (usuario_id, finalidade, email, token_hash, criado_em, expira_em)
                VALUES (?, ?, 'token@umbra.dev', ?, now(), now() + %s)
                """.formatted(validade), usuario, finalidade, hash);
    }
}
