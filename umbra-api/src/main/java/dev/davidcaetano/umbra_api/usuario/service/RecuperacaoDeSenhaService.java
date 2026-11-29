package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.ContaJaTemSenhaException;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;

// A resposta do pedido é a mesma exista a conta ou não (OWASP Forgot Password): nada aqui lança exceção que dependa
// da conta, e o limite por conta descarta em silêncio.
@Slf4j
@Service
public class RecuperacaoDeSenhaService {

    private static final FinalidadeDoToken FINALIDADE = FinalidadeDoToken.REDEFINICAO_DE_SENHA;

    private final UsuarioRepository usuarioRepository;
    private final TokensDeConta tokens;
    private final LimiteDeEnvios limiteDeEnvios;
    private final ApplicationEventPublisher eventos;
    private final ContaProperties.LinkPorEmail regras;
    private final RegraDeEnvios regraDeEnvios;
    private final Clock clock;

    public RecuperacaoDeSenhaService(UsuarioRepository usuarioRepository, TokensDeConta tokens,
                                     LimiteDeEnvios limiteDeEnvios, ApplicationEventPublisher eventos,
                                     ContaProperties propriedades, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.tokens = tokens;
        this.limiteDeEnvios = limiteDeEnvios;
        this.eventos = eventos;
        this.regras = propriedades.redefinicaoDeSenha();
        this.regraDeEnvios = new RegraDeEnvios(regras.intervaloEntreEnvios(), regras.enviosPorDia());
        this.clock = clock;
    }

    @Transactional
    public void solicitar(String email) {
        usuarioRepository.travarAtivoPorEmail(UsuarioEntity.normalizarEmail(email))
                .ifPresent(usuario -> enviarSeDentroDoLimite(usuario,
                        usuario.temSenha() ? LinkDaConta.REDEFINICAO_DE_SENHA : LinkDaConta.DEFINICAO_DE_SENHA));
    }

    // Aqui quem pede é o dono da sessão, então o limite da conta pode responder 429 sem revelar nada a terceiros.
    @Transactional
    public void solicitarDefinicao(Long usuarioId) {
        UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId).orElseThrow(UsuarioNaoEncontradoException::new);
        if (usuario.temSenha()) {
            throw new ContaJaTemSenhaException();
        }
        OffsetDateTime agora = OffsetDateTime.now(clock);
        limiteDeEnvios.esperaAntesDoProximo(usuarioId, FINALIDADE, regraDeEnvios, agora).ifPresent(espera -> {
            throw new TentativasDemaisException(espera);
        });
        emitir(usuario, LinkDaConta.DEFINICAO_DE_SENHA, agora);
    }

    private void enviarSeDentroDoLimite(UsuarioEntity usuario, LinkDaConta link) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        if (limiteDeEnvios.esperaAntesDoProximo(usuario.getId(), FINALIDADE, regraDeEnvios, agora).isPresent()) {
            log.info("Pedido de link de senha descartado pelo limite da conta: usuarioId={}", usuario.getId());
            return;
        }
        emitir(usuario, link, agora);
    }

    private void emitir(UsuarioEntity usuario, LinkDaConta link, OffsetDateTime agora) {
        String token = tokens.emitir(usuario, FINALIDADE, regras.validade(), agora);
        eventos.publishEvent(new LinkDaContaSolicitado(usuario.getId(), usuario.getEmail(), link, token));
    }
}
