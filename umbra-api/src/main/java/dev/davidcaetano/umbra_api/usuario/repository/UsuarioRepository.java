package dev.davidcaetano.umbra_api.usuario.repository;

import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<UsuarioEntity, Long> {

    boolean existsByEmail(String email);

    Optional<UsuarioEntity> findByEmail(String email);

    Optional<UsuarioEntity> findByIdAndAtivoTrue(Long id);

    boolean existsByIdAndAtivoTrue(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM UsuarioEntity u WHERE u.id = :id AND u.ativo = true")
    Optional<UsuarioEntity> travarAtivo(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM UsuarioEntity u WHERE u.email = :email AND u.ativo = true")
    Optional<UsuarioEntity> travarAtivoPorEmail(@Param("email") String email);

    @Query("""
            SELECT new dev.davidcaetano.umbra_api.usuario.repository.CredenciaisDaConta(u.credenciaisAlteradasEm)
              FROM UsuarioEntity u
             WHERE u.id = :id
            """)
    Optional<CredenciaisDaConta> credenciaisDe(@Param("id") Long id);

    Optional<UsuarioEntity> findByDiscordId(String discordId);

    Optional<UsuarioEntity> findByGoogleId(String googleId);

    @Modifying
    @Query(value = "INSERT INTO conta_excluida (usuario_id, excluida_em) VALUES (:id, :em)", nativeQuery = true)
    void registrarExclusao(@Param("id") Long id, @Param("em") OffsetDateTime em);

    @Modifying
    @Query(value = "DELETE FROM conta_excluida WHERE excluida_em < :limite", nativeQuery = true)
    void esquecerExclusoesAnterioresA(@Param("limite") OffsetDateTime limite);
}
