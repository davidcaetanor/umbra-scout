package dev.davidcaetano.umbra_api.usuario.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Component
public class RevogacaoDeSessao implements OAuth2TokenValidator<Jwt> {

    // Recusa só o token anterior a uma troca de credencial; conta inexistente ou desativada segue para a rota, que
    // responde 404 como o contrato já documenta. Instância única: uma mudança feita fora do esquecer() leva até o tempo
    // do cache para valer.
    private static final Duration VALIDADE_DO_CACHE = Duration.ofSeconds(30);
    private static final int MAXIMO_DE_CONTAS_EM_MEMORIA = 10_000;
    private static final OAuth2Error SESSAO_REVOGADA = new OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN,
            "Sessão encerrada para esta conta", null);

    private final UsuarioRepository usuarioRepository;
    private final Cache<Long, SituacaoDaConta> contas;

    @Autowired
    public RevogacaoDeSessao(UsuarioRepository usuarioRepository) {
        this(usuarioRepository, VALIDADE_DO_CACHE);
    }

    RevogacaoDeSessao(UsuarioRepository usuarioRepository, Duration validadeDoCache) {
        this.usuarioRepository = usuarioRepository;
        this.contas = Caffeine.newBuilder()
                .expireAfterWrite(validadeDoCache)
                .maximumSize(MAXIMO_DE_CONTAS_EM_MEMORIA)
                .build();
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        Instant emitidoEm = token.getIssuedAt();
        Optional<Long> usuarioId = usuarioDoAssunto(token.getSubject());
        if (emitidoEm == null || usuarioId.isEmpty()) {
            return OAuth2TokenValidatorResult.failure(SESSAO_REVOGADA);
        }

        SituacaoDaConta conta = contas.get(usuarioId.get(), this::consultar);
        boolean vigente = conta == null || conta.aceita(emitidoEm);
        return vigente ? OAuth2TokenValidatorResult.success() : OAuth2TokenValidatorResult.failure(SESSAO_REVOGADA);
    }

    public void esquecer(Long usuarioId) {
        contas.invalidate(usuarioId);
    }

    // Conta ausente não entra no cache: devolver null ao Caffeine deixa a próxima consulta ir ao banco.
    private SituacaoDaConta consultar(Long usuarioId) {
        return usuarioRepository.credenciaisDe(usuarioId)
                .map(conta -> new SituacaoDaConta(conta.credenciaisAlteradasEm() == null
                        ? null
                        : conta.credenciaisAlteradasEm().toInstant()))
                .orElse(null);
    }

    private record SituacaoDaConta(Instant credenciaisAlteradasEm) {

        boolean aceita(Instant emitidoEm) {
            return credenciaisAlteradasEm == null || !emitidoEm.isBefore(credenciaisAlteradasEm);
        }
    }

    private static Optional<Long> usuarioDoAssunto(String assunto) {
        try {
            return Optional.ofNullable(assunto).map(Long::valueOf);
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }
}
