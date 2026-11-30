package dev.davidcaetano.umbra_api.usuario.repository;

import dev.davidcaetano.umbra_api.usuario.entity.TokenDeContaEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface TokenDeContaRepository extends Repository<TokenDeContaEntity, Long> {

    TokenDeContaEntity save(TokenDeContaEntity token);

    // Um UPDATE só decide e consome: dois cliques simultâneos não usam o mesmo token, e o token emitido para um email
    // que a conta já não tem não vale.
    @Query(value = """
            UPDATE token_de_conta t
               SET usado_em = :agora
              FROM usuario u
             WHERE t.token_hash = :tokenHash
               AND t.finalidade = :finalidade
               AND t.usado_em IS NULL
               AND t.invalidado_em IS NULL
               AND t.expira_em > :agora
               AND u.id = t.usuario_id
               AND u.email = t.email
               AND u.ativo
            RETURNING t.usuario_id
            """, nativeQuery = true)
    @Transactional
    Optional<Long> consumir(@Param("tokenHash") String tokenHash, @Param("finalidade") String finalidade,
                            @Param("agora") OffsetDateTime agora);

    // Na troca, o token é do email de destino, que a conta ainda não tem; quem decide se o destino segue livre é o
    // índice único de usuario.email na gravação.
    @Query(value = """
            UPDATE token_de_conta t
               SET usado_em = :agora
              FROM usuario u
             WHERE t.token_hash = :tokenHash
               AND t.finalidade = 'TROCA_DE_EMAIL'
               AND t.usado_em IS NULL
               AND t.invalidado_em IS NULL
               AND t.expira_em > :agora
               AND u.id = t.usuario_id
               AND u.ativo
            RETURNING t.usuario_id AS usuarioId, t.email AS email
            """, nativeQuery = true)
    @Transactional
    Optional<TokenDeTrocaConsumido> consumirTroca(@Param("tokenHash") String tokenHash,
                                                  @Param("agora") OffsetDateTime agora);

    @Modifying
    @Query(value = """
            UPDATE token_de_conta
               SET invalidado_em = :agora
             WHERE usuario_id = :usuarioId
               AND finalidade = :finalidade
               AND usado_em IS NULL
               AND invalidado_em IS NULL
            """, nativeQuery = true)
    int invalidarAbertos(@Param("usuarioId") Long usuarioId, @Param("finalidade") String finalidade,
                         @Param("agora") OffsetDateTime agora);

    @Query("""
            SELECT t.criadoEm
              FROM TokenDeContaEntity t
             WHERE t.usuarioId = :usuarioId
               AND t.finalidade = :finalidade
               AND t.criadoEm > :desde
             ORDER BY t.criadoEm
            """)
    List<OffsetDateTime> emitidosDesde(@Param("usuarioId") Long usuarioId,
                                       @Param("finalidade") FinalidadeDoToken finalidade,
                                       @Param("desde") OffsetDateTime desde);
}
