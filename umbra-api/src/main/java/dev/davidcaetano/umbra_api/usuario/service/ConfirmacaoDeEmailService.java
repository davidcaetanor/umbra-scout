package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.EmailJaConfirmadoException;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import dev.davidcaetano.umbra_api.usuario.TokenDeContaInvalidoException;
import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
public class ConfirmacaoDeEmailService {

    private static final FinalidadeDoToken FINALIDADE = FinalidadeDoToken.CONFIRMACAO_DE_EMAIL;
    private static final Duration JANELA_DOS_ENVIOS = Duration.ofDays(1);

    private final UsuarioRepository usuarioRepository;
    private final TokensDeConta tokens;
    private final ApplicationEventPublisher eventos;
    private final ContaProperties.ConfirmacaoDeEmail regras;
    private final Clock clock;

    public ConfirmacaoDeEmailService(UsuarioRepository usuarioRepository, TokensDeConta tokens,
                                     ApplicationEventPublisher eventos, ContaProperties propriedades, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.tokens = tokens;
        this.eventos = eventos;
        this.regras = propriedades.confirmacaoDeEmail();
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void solicitarNoCadastro(UsuarioEntity usuario) {
        solicitar(usuario, OffsetDateTime.now(clock));
    }

    @Transactional
    public void reenviar(Long usuarioId) {
        UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId).orElseThrow(UsuarioNaoEncontradoException::new);
        if (usuario.isEmailConfirmado()) {
            throw new EmailJaConfirmadoException();
        }

        OffsetDateTime agora = OffsetDateTime.now(clock);
        aguardarSeNecessario(usuarioId, agora).ifPresent(espera -> {
            log.info("Reenvio de confirmacao recusado pelo limite da conta: usuarioId={}", usuarioId);
            throw new TentativasDemaisException(espera);
        });
        solicitar(usuario, agora);
    }

    @Transactional
    public void confirmar(String token) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        Long usuarioId = tokens.consumir(token, FINALIDADE, agora).orElseThrow(TokenDeContaInvalidoException::new);
        UsuarioEntity usuario = usuarioRepository.findByIdAndAtivoTrue(usuarioId)
                .orElseThrow(TokenDeContaInvalidoException::new);
        usuario.confirmarEmail(agora);
        log.info("Email confirmado: usuarioId={}", usuarioId);
    }

    private void solicitar(UsuarioEntity usuario, OffsetDateTime agora) {
        String token = tokens.emitir(usuario, FINALIDADE, regras.validade(), agora);
        eventos.publishEvent(new ConfirmacaoDeEmailSolicitada(usuario.getId(), usuario.getEmail(), token));
    }

    private Optional<Duration> aguardarSeNecessario(Long usuarioId, OffsetDateTime agora) {
        List<OffsetDateTime> emitidos = tokens.emitidosDesde(usuarioId, FINALIDADE, agora.minus(JANELA_DOS_ENVIOS));
        if (emitidos.isEmpty()) {
            return Optional.empty();
        }

        Duration desdeOUltimo = Duration.between(emitidos.getLast(), agora);
        if (desdeOUltimo.compareTo(regras.intervaloEntreEnvios()) < 0) {
            return Optional.of(regras.intervaloEntreEnvios().minus(desdeOUltimo));
        }
        if (emitidos.size() >= regras.enviosPorDia()) {
            return Optional.of(Duration.between(agora, emitidos.getFirst().plus(JANELA_DOS_ENVIOS)));
        }
        return Optional.empty();
    }
}
