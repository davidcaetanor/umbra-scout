package dev.davidcaetano.umbra_api.usuario.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Objects;

@Entity
@DynamicUpdate
@Table(name = "usuario")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UsuarioEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    private String senhaHash;

    private String discordId;

    private String googleId;

    @Column(nullable = false)
    private String nomeExibicao;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 8)
    private String cep;

    private String cidade;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 2)
    private String uf;

    @Column(nullable = false)
    @ColumnDefault("true")
    private boolean ativo = true;

    @Column(nullable = false)
    private OffsetDateTime criadoEm;

    @Column(nullable = false)
    private OffsetDateTime atualizadoEm;

    private OffsetDateTime emailConfirmadoEm;

    private OffsetDateTime credenciaisAlteradasEm;

    public static UsuarioEntity comSenha(String email, String senhaHash, String nomeExibicao,
                                         OffsetDateTime dataHoraAgora) {
        UsuarioEntity usuario = novo(email, nomeExibicao, dataHoraAgora);
        usuario.senhaHash = obrigatorio(senhaHash, "senhaHash");
        return usuario;
    }

    public static UsuarioEntity comDiscord(String email, String discordId, String nomeExibicao,
                                           OffsetDateTime dataHoraAgora) {
        UsuarioEntity usuario = novo(email, nomeExibicao, dataHoraAgora);
        usuario.discordId = obrigatorio(discordId, "discordId");
        usuario.emailConfirmadoEm = dataHoraAgora;
        return usuario;
    }

    public static UsuarioEntity comGoogle(String email, String googleId, String nomeExibicao,
                                          OffsetDateTime dataHoraAgora) {
        UsuarioEntity usuario = novo(email, nomeExibicao, dataHoraAgora);
        usuario.googleId = obrigatorio(googleId, "googleId");
        usuario.emailConfirmadoEm = dataHoraAgora;
        return usuario;
    }

    public void vincularDiscord(String discordId, OffsetDateTime dataHoraAgora) {
        this.discordId = obrigatorio(discordId, "discordId");
        assumirPorEmailVerificado(dataHoraAgora);
    }

    public void vincularGoogle(String googleId, OffsetDateTime dataHoraAgora) {
        this.googleId = obrigatorio(googleId, "googleId");
        assumirPorEmailVerificado(dataHoraAgora);
    }

    public void confirmarEmail(OffsetDateTime dataHoraAgora) {
        Objects.requireNonNull(dataHoraAgora, "dataHoraAgora é obrigatório");
        if (emailConfirmadoEm == null) {
            this.emailConfirmadoEm = dataHoraAgora;
            this.atualizadoEm = dataHoraAgora;
        }
    }

    public boolean isEmailConfirmado() {
        return emailConfirmadoEm != null;
    }

    // A senha de conta sem email confirmado pode ter sido criada por quem não é dono do email; o provedor que verificou
    // o email decide a posse, e a senha e as sessões abertas por ela deixam de valer.
    private void assumirPorEmailVerificado(OffsetDateTime dataHoraAgora) {
        Objects.requireNonNull(dataHoraAgora, "dataHoraAgora é obrigatório");
        if (emailConfirmadoEm == null && senhaHash != null) {
            this.senhaHash = null;
            this.credenciaisAlteradasEm = noSegundo(dataHoraAgora);
        }
        confirmarEmail(dataHoraAgora);
        this.atualizadoEm = dataHoraAgora;
    }

    public void informarCep(String cep) {
        this.cep = obrigatorio(cep, "cep");
        this.cidade = null;
        this.uf = null;
    }

    public void informarCepComRegiao(String cep, String cidade, String uf) {
        this.cep = obrigatorio(cep, "cep");
        this.cidade = obrigatorio(cidade, "cidade");
        this.uf = obrigatorio(uf, "uf");
    }

    // O JWT guarda o iat em segundos: marcar o segundo seguinte encerra também a sessão aberta no mesmo segundo da
    // troca, o que obriga a entrar de novo com a senha nova.
    public void substituirSenha(String senhaHash, OffsetDateTime dataHoraAgora) {
        this.senhaHash = obrigatorio(senhaHash, "senhaHash");
        this.credenciaisAlteradasEm = noSegundo(dataHoraAgora).plusSeconds(1);
        this.atualizadoEm = dataHoraAgora;
    }

    // O email novo chega confirmado pelo link enviado a ele; as sessões abertas com o email antigo terminam.
    public void trocarEmail(String novoEmail, OffsetDateTime dataHoraAgora) {
        this.email = normalizarEmail(novoEmail);
        this.emailConfirmadoEm = dataHoraAgora;
        this.credenciaisAlteradasEm = noSegundo(dataHoraAgora).plusSeconds(1);
        this.atualizadoEm = dataHoraAgora;
    }

    public boolean temSenha() {
        return senhaHash != null;
    }

    public void removerCep() {
        this.cep = null;
        this.cidade = null;
        this.uf = null;
    }

    public void renomear(String nomeExibicao, OffsetDateTime dataHoraAgora) {
        this.nomeExibicao = obrigatorio(nomeExibicao, "nomeExibicao");
        this.atualizadoEm = Objects.requireNonNull(dataHoraAgora, "dataHoraAgora é obrigatório");
    }

    public static String normalizarEmail(String email) {
        return obrigatorio(email, "email").toLowerCase(Locale.ROOT);
    }

    private static UsuarioEntity novo(String email, String nomeExibicao, OffsetDateTime dataHoraAgora) {
        Objects.requireNonNull(dataHoraAgora, "dataHoraAgora é obrigatório");

        UsuarioEntity usuario = new UsuarioEntity();
        usuario.email = normalizarEmail(email);
        usuario.nomeExibicao = obrigatorio(nomeExibicao, "nomeExibicao");
        usuario.criadoEm = dataHoraAgora;
        usuario.atualizadoEm = dataHoraAgora;
        return usuario;
    }

    // O iat do JWT tem precisão de segundo; a marca de troca de credencial também, para o token emitido logo depois
    // da troca não ser recusado.
    private static OffsetDateTime noSegundo(OffsetDateTime dataHora) {
        return dataHora.truncatedTo(ChronoUnit.SECONDS);
    }

    private static String obrigatorio(String valor, String campo) {
        Objects.requireNonNull(valor, campo + " é obrigatório");
        String limpo = valor.trim();
        if (limpo.isEmpty()) {
            throw new IllegalArgumentException(campo + " não pode ser vazio");
        }
        return limpo;
    }
}
