package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.entity.TokenDeContaEntity;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.repository.TokenDeContaRepository;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Component
public class TokensDeConta {

    private static final int BYTES_DO_TOKEN = 32;
    private static final Pattern FORMATO_DO_TOKEN = Pattern.compile("^[A-Za-z0-9_-]{43}$");
    private static final Base64.Encoder BASE64_URL = Base64.getUrlEncoder().withoutPadding();

    private final TokenDeContaRepository repositorio;
    private final SecureRandom aleatorio = new SecureRandom();

    public TokensDeConta(TokenDeContaRepository repositorio) {
        this.repositorio = repositorio;
    }

    public String emitir(UsuarioEntity usuario, FinalidadeDoToken finalidade, Duration validade,
                         OffsetDateTime dataHoraAgora) {
        return emitirPara(usuario, usuario.getEmail(), finalidade, validade, dataHoraAgora);
    }

    public String emitirPara(UsuarioEntity usuario, String destino, FinalidadeDoToken finalidade, Duration validade,
                             OffsetDateTime dataHoraAgora) {
        invalidarAbertos(usuario.getId(), finalidade, dataHoraAgora);

        byte[] bytes = new byte[BYTES_DO_TOKEN];
        aleatorio.nextBytes(bytes);
        String token = BASE64_URL.encodeToString(bytes);
        repositorio.save(TokenDeContaEntity.emitir(usuario.getId(), finalidade, destino, hash(token),
                dataHoraAgora, validade));
        return token;
    }

    public Optional<Long> consumir(String token, FinalidadeDoToken finalidade, OffsetDateTime dataHoraAgora) {
        String tokenHash = hash(token == null ? "" : token);
        if (token == null || !FORMATO_DO_TOKEN.matcher(token).matches()) {
            return Optional.empty();
        }
        return repositorio.consumir(tokenHash, finalidade.name(), dataHoraAgora);
    }

    public Optional<TrocaPendente> consumirTroca(String token, OffsetDateTime dataHoraAgora) {
        if (token == null || !FORMATO_DO_TOKEN.matcher(token).matches()) {
            return Optional.empty();
        }
        return repositorio.consumirTroca(hash(token), dataHoraAgora)
                .map(troca -> new TrocaPendente(troca.getUsuarioId(), troca.getEmail()));
    }

    public void invalidarAbertos(Long usuarioId, FinalidadeDoToken finalidade, OffsetDateTime dataHoraAgora) {
        repositorio.invalidarAbertos(usuarioId, finalidade.name(), dataHoraAgora);
    }

    public List<OffsetDateTime> emitidosDesde(Long usuarioId, FinalidadeDoToken finalidade, OffsetDateTime desde) {
        return repositorio.emitidosDesde(usuarioId, finalidade, desde);
    }

    // O token tem 256 bits aleatórios, então SHA-256 sem sal basta e permite buscar pelo hash; quem lê o banco não
    // consegue usar o link.
    static String hash(String token) {
        try {
            byte[] resumo = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumo);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível na JVM", e);
        }
    }
}
