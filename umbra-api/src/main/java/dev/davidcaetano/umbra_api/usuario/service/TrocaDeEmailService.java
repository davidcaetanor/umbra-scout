package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.ContaSemSenhaException;
import dev.davidcaetano.umbra_api.usuario.EmailJaCadastradoException;
import dev.davidcaetano.umbra_api.usuario.NovoEmailIgualAoAtualException;
import dev.davidcaetano.umbra_api.usuario.SenhaAtualIncorretaException;
import dev.davidcaetano.umbra_api.usuario.TentativasDemaisException;
import dev.davidcaetano.umbra_api.usuario.TokenDeContaInvalidoException;
import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeEmailRequest;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.properties.ContaProperties;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.OffsetDateTime;

// OWASP Authentication Cheat Sheet: troca de email exige a senha atual, só vale depois do clique no endereço novo e
// avisa o endereço antigo.
@Slf4j
@Service
public class TrocaDeEmailService {

    private static final FinalidadeDoToken FINALIDADE = FinalidadeDoToken.TROCA_DE_EMAIL;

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

    public TrocaDeEmailService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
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
        this.regras = propriedades.trocaDeEmail();
        this.regraDeEnvios = new RegraDeEnvios(regras.intervaloEntreEnvios(), regras.enviosPorDia());
        this.clock = clock;
    }

    public void solicitar(Long usuarioId, TrocaDeEmailRequest troca) {
        String novoEmail = UsuarioEntity.normalizarEmail(troca.novoEmail());
        transacao.executeWithoutResult(status -> {
            UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId)
                    .orElseThrow(UsuarioNaoEncontradoException::new);
            exigirSenhaAtual(usuario, troca.senhaAtual());
            if (novoEmail.equals(usuario.getEmail())) {
                throw new NovoEmailIgualAoAtualException();
            }
            if (usuarioRepository.existsByEmail(novoEmail)) {
                throw new EmailJaCadastradoException();
            }
            OffsetDateTime agora = OffsetDateTime.now(clock);
            limiteDeEnvios.esperaAntesDoProximo(usuarioId, FINALIDADE, regraDeEnvios, agora).ifPresent(espera -> {
                throw new TentativasDemaisException(espera);
            });
            String token = tokens.emitirPara(usuario, novoEmail, FINALIDADE, regras.validade(), agora);
            eventos.publishEvent(new LinkDaContaSolicitado(usuarioId, novoEmail, LinkDaConta.TROCA_DE_EMAIL, token));
        });
        log.info("Troca de email pedida: usuarioId={}", usuarioId);
    }

    public void confirmar(String token) {
        Long usuarioId;
        try {
            usuarioId = transacao.execute(status -> aplicar(token));
        } catch (DataIntegrityViolationException ex) {
            throw new EmailJaCadastradoException();
        }
        revogacao.esquecer(usuarioId);
        log.info("Email trocado e sessoes encerradas: usuarioId={}", usuarioId);
    }

    private Long aplicar(String token) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        TrocaPendente troca = tokens.consumirTroca(token, agora).orElseThrow(TokenDeContaInvalidoException::new);
        UsuarioEntity usuario = usuarioRepository.travarAtivo(troca.usuarioId())
                .orElseThrow(TokenDeContaInvalidoException::new);
        String emailAntigo = usuario.getEmail();
        usuario.trocarEmail(troca.novoEmail(), agora);
        usuarioRepository.saveAndFlush(usuario);
        eventos.publishEvent(new ContaAlterada(usuario.getId(), emailAntigo, AlteracaoDaConta.EMAIL_ALTERADO));
        return usuario.getId();
    }

    private void exigirSenhaAtual(UsuarioEntity usuario, String senhaAtual) {
        if (!usuario.temSenha()) {
            throw new ContaSemSenhaException();
        }
        if (!passwordEncoder.matches(senhaAtual, usuario.getSenhaHash())) {
            throw new SenhaAtualIncorretaException();
        }
    }
}
