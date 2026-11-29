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
import java.time.OffsetDateTime;

@Slf4j
@Service
public class ConfirmacaoDeEmailService {

    private static final FinalidadeDoToken FINALIDADE = FinalidadeDoToken.CONFIRMACAO_DE_EMAIL;

    private final UsuarioRepository usuarioRepository;
    private final TokensDeConta tokens;
    private final LimiteDeEnvios limiteDeEnvios;
    private final ApplicationEventPublisher eventos;
    private final ContaProperties.ConfirmacaoDeEmail regras;
    private final RegraDeEnvios regraDeEnvios;
    private final Clock clock;

    public ConfirmacaoDeEmailService(UsuarioRepository usuarioRepository, TokensDeConta tokens,
                                     LimiteDeEnvios limiteDeEnvios, ApplicationEventPublisher eventos, ContaProperties propriedades, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.tokens = tokens;
        this.limiteDeEnvios = limiteDeEnvios;
        this.eventos = eventos;
        this.regras = propriedades.confirmacaoDeEmail();
        this.regraDeEnvios = new RegraDeEnvios(regras.intervaloEntreEnvios(), regras.enviosPorDia());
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
        limiteDeEnvios.esperaAntesDoProximo(usuarioId, FINALIDADE, regraDeEnvios, agora).ifPresent(espera -> {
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
}
