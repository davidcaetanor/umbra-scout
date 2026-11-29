package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.ContaJaTemSenhaException;
import dev.davidcaetano.umbra_api.usuario.ContaSemSenhaException;
import dev.davidcaetano.umbra_api.usuario.SenhaAtualIncorretaException;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import dev.davidcaetano.umbra_api.usuario.TokenDeContaInvalidoException;
import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.OffsetDateTime;

// LGPD (RF-11): exclusão física. Monitoramentos, avisos, emails de aviso e tokens saem pelo ON DELETE CASCADE das
// chaves estrangeiras; a linha travada serializa a exclusão com o despacho de avisos.
@Slf4j
@Service
public class ExclusaoDeContaService {

    private static final FinalidadeDoToken FINALIDADE = FinalidadeDoToken.EXCLUSAO_DE_CONTA;

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokensDeConta tokens;
    private final LimiteDeEnvios limiteDeEnvios;
    private final RevogacaoDeSessao revogacao;
    private final ApplicationEventPublisher eventos;
    private final TransactionTemplate transacao;
    private final ContaProperties.LinkPorEmail regras;
    private final RegraDeEnvios regraDeEnvios;
    private final Clock clock;

    public ExclusaoDeContaService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
                                  TokensDeConta tokens, LimiteDeEnvios limiteDeEnvios, RevogacaoDeSessao revogacao,
                                  ApplicationEventPublisher eventos, TransactionTemplate transacao,
                                  ContaProperties propriedades, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.limiteDeEnvios = limiteDeEnvios;
        this.revogacao = revogacao;
        this.eventos = eventos;
        this.transacao = transacao;
        this.regras = propriedades.exclusaoDeConta();
        this.regraDeEnvios = new RegraDeEnvios(regras.intervaloEntreEnvios(), regras.enviosPorDia());
        this.clock = clock;
    }

    public void excluirComSenha(Long usuarioId, String senhaAtual) {
        transacao.executeWithoutResult(status -> {
            UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId)
                    .orElseThrow(UsuarioNaoEncontradoException::new);
            if (!usuario.temSenha()) {
                throw new ContaSemSenhaException();
            }
            if (!passwordEncoder.matches(senhaAtual, usuario.getSenhaHash())) {
                throw new SenhaAtualIncorretaException();
            }
            excluir(usuario);
        });
        concluir(usuarioId);
    }

    // Conta só Discord ou Google não tem senha para reautenticar, e o Discord não informa quando a pessoa entrou;
    // o link no email faz esse papel (DECISOES.md §2, T5.2b, item 3).
    public void solicitarLink(Long usuarioId) {
        transacao.executeWithoutResult(status -> {
            UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId)
                    .orElseThrow(UsuarioNaoEncontradoException::new);
            if (usuario.temSenha()) {
                throw new ContaJaTemSenhaException();
            }
            OffsetDateTime agora = OffsetDateTime.now(clock);
            limiteDeEnvios.esperaAntesDoProximo(usuarioId, FINALIDADE, regraDeEnvios, agora).ifPresent(espera -> {
                throw new TentativasDemaisException(espera);
            });
            String token = tokens.emitir(usuario, FINALIDADE, regras.validade(), agora);
            eventos.publishEvent(new LinkDaContaSolicitado(usuarioId, usuario.getEmail(), LinkDaConta.EXCLUSAO_DE_CONTA,
                    token));
        });
    }

    public void excluirPorLink(String token) {
        Long usuarioId = transacao.execute(status -> {
            Long dono = tokens.consumir(token, FINALIDADE, OffsetDateTime.now(clock))
                    .orElseThrow(TokenDeContaInvalidoException::new);
            excluir(usuarioRepository.travarAtivo(dono).orElseThrow(TokenDeContaInvalidoException::new));
            return dono;
        });
        concluir(usuarioId);
    }

    private void excluir(UsuarioEntity usuario) {
        usuarioRepository.delete(usuario);
        usuarioRepository.flush();
    }

    private void concluir(Long usuarioId) {
        revogacao.esquecer(usuarioId);
        log.info("Conta excluida: usuarioId={}", usuarioId);
    }
}
