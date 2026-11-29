package dev.davidcaetano.umbra_api.usuario.entity;

import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Objects;

@Entity
@Table(name = "token_de_conta")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TokenDeContaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private Long usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private FinalidadeDoToken finalidade;

    @Column(nullable = false, updatable = false)
    private String email;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(nullable = false, updatable = false, length = 64)
    private String tokenHash;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime criadoEm;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime expiraEm;

    @Column(insertable = false, updatable = false)
    private OffsetDateTime usadoEm;

    @Column(insertable = false, updatable = false)
    private OffsetDateTime invalidadoEm;

    public static TokenDeContaEntity emitir(Long usuarioId, FinalidadeDoToken finalidade, String email,
                                            String tokenHash, OffsetDateTime dataHoraAgora, Duration validade) {
        Objects.requireNonNull(dataHoraAgora, "dataHoraAgora é obrigatório");
        Objects.requireNonNull(validade, "validade é obrigatória");
        if (validade.isNegative() || validade.isZero()) {
            throw new IllegalArgumentException("validade deve ser positiva");
        }

        TokenDeContaEntity token = new TokenDeContaEntity();
        token.usuarioId = Objects.requireNonNull(usuarioId, "usuarioId é obrigatório");
        token.finalidade = Objects.requireNonNull(finalidade, "finalidade é obrigatória");
        token.email = Objects.requireNonNull(email, "email é obrigatório");
        token.tokenHash = Objects.requireNonNull(tokenHash, "tokenHash é obrigatório");
        token.criadoEm = dataHoraAgora;
        token.expiraEm = dataHoraAgora.plus(validade);
        return token;
    }
}
