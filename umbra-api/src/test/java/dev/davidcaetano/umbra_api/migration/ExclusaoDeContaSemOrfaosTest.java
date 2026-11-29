package dev.davidcaetano.umbra_api.migration;

import dev.davidcaetano.umbra_api.comum.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace;
import org.springframework.boot.jdbc.test.autoconfigure.JdbcTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

// LGPD (RF-11): apagar a conta apaga tudo o que pende dela. A verificação pelo catálogo do Postgres protege as tabelas
// que ainda não existem: uma chave estrangeira nova para usuario, ou para uma tabela que dependa dele, sem
// ON DELETE CASCADE, faz este teste falhar antes de a exclusão passar a deixar linha órfã ou a ser recusada.
@JdbcTest
@AutoConfigureTestDatabase(replace = Replace.NONE)
class ExclusaoDeContaSemOrfaosTest extends IntegrationTestBase {

    private static final String CHAVES_ESTRANGEIRAS = """
            SELECT filha.relname AS filha, mae.relname AS mae, c.conname AS chave, c.confdeltype AS regra
              FROM pg_constraint c
              JOIN pg_class filha ON filha.oid = c.conrelid
              JOIN pg_class mae ON mae.oid = c.confrelid
             WHERE c.contype = 'f'
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void todaTabelaQueDependeDaContaDeveSerApagadaEmCascata() {
        List<ChaveEstrangeira> chaves = jdbc.query(CHAVES_ESTRANGEIRAS, (linha, i) -> new ChaveEstrangeira(
                linha.getString("filha"), linha.getString("mae"), linha.getString("chave"), linha.getString("regra")));

        Set<String> alcancadas = new HashSet<>();
        Deque<String> pendentes = new ArrayDeque<>(List.of("usuario"));
        List<String> semCascata = new ArrayList<>();
        while (!pendentes.isEmpty()) {
            String mae = pendentes.pop();
            for (ChaveEstrangeira chave : chaves) {
                if (!chave.mae().equals(mae)) {
                    continue;
                }
                if (!chave.emCascata()) {
                    semCascata.add(chave.filha() + "." + chave.nome());
                } else if (alcancadas.add(chave.filha())) {
                    pendentes.push(chave.filha());
                }
            }
        }

        assertThat(semCascata).as("chaves sem ON DELETE CASCADE a partir de usuario").isEmpty();
        assertThat(alcancadas).contains("token_de_conta", "monitoramento", "aviso_de_alvo", "aviso_de_alvo_loja",
                "email_de_aviso");
    }

    @Test
    void apagarAContaNaoDeveDeixarLinhaQueDependaDela() {
        Long usuario = jdbc.queryForObject("""
                INSERT INTO usuario (email, senha_hash, nome_exibicao, cep) VALUES ('orfaos@umbra.dev', 'hash', 'Pessoa',
                '01310100') RETURNING id
                """, Long.class);
        Long produto = jdbc.queryForObject(
                "INSERT INTO produto (tipo, nome) VALUES ('JOGO', 'Hollow Knight') RETURNING id", Long.class);
        Long monitoramento = jdbc.queryForObject("""
                INSERT INTO monitoramento (usuario_id, produto_id, preco_alvo_centavos) VALUES (?, ?, 5000) RETURNING id
                """, Long.class, usuario, produto);
        jdbc.update("""
                INSERT INTO aviso_de_alvo (monitoramento_id, motivo, melhor_preco_centavos, registrado_em)
                VALUES (?, 'ENTRADA', 4500, now())
                """, monitoramento);
        jdbc.update("INSERT INTO email_de_aviso (usuario_id, enviado_em, itens) VALUES (?, now(), 1)", usuario);
        jdbc.update("""
                INSERT INTO token_de_conta (usuario_id, finalidade, email, token_hash, criado_em, expira_em)
                VALUES (?, 'EXCLUSAO_DE_CONTA', 'orfaos@umbra.dev', repeat('a', 64), now(), now() + interval '1 hour')
                """, usuario);

        jdbc.update("DELETE FROM usuario WHERE id = ?", usuario);

        assertThat(contar("SELECT count(*) FROM usuario WHERE id = ?", usuario)).isZero();
        assertThat(contar("SELECT count(*) FROM monitoramento WHERE usuario_id = ?", usuario)).isZero();
        assertThat(contar("SELECT count(*) FROM aviso_de_alvo WHERE monitoramento_id = ?", monitoramento)).isZero();
        assertThat(contar("SELECT count(*) FROM email_de_aviso WHERE usuario_id = ?", usuario)).isZero();
        assertThat(contar("SELECT count(*) FROM token_de_conta WHERE usuario_id = ?", usuario)).isZero();
        assertThat(contar("SELECT count(*) FROM produto WHERE id = ?", produto)).isEqualTo(1L);
    }

    private long contar(String consulta, Long id) {
        return jdbc.queryForObject(consulta, Long.class, id);
    }

    private record ChaveEstrangeira(String filha, String mae, String nome, String regra) {

        boolean emCascata() {
            return "c".equals(regra);
        }
    }
}
