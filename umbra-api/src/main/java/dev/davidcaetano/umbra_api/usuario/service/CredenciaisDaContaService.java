package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.ContaSemSenhaException;
import dev.davidcaetano.umbra_api.usuario.SenhaAtualIncorretaException;
import dev.davidcaetano.umbra_api.usuario.TokenDeContaInvalidoException;
import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeSenhaRequest;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.enums.FinalidadeDoToken;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.OffsetDateTime;

@Slf4j
@Service
public class CredenciaisDaContaService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokensDeConta tokens;
    private final RevogacaoDeSessao revogacao;
    private final ApplicationEventPublisher eventos;
    private final TransactionTemplate transacao;
    private final Clock clock;

    public CredenciaisDaContaService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
                                     TokensDeConta tokens, RevogacaoDeSessao revogacao,
                                     ApplicationEventPublisher eventos, TransactionTemplate transacao, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.revogacao = revogacao;
        this.eventos = eventos;
        this.transacao = transacao;
        this.clock = clock;
    }

    public void trocarSenha(Long usuarioId, TrocaDeSenhaRequest troca) {
        String novoHash = passwordEncoder.encode(troca.novaSenha());
        transacao.executeWithoutResult(status -> {
            UsuarioEntity usuario = usuarioRepository.travarAtivo(usuarioId)
                    .orElseThrow(UsuarioNaoEncontradoException::new);
            if (!usuario.temSenha()) {
                throw new ContaSemSenhaException();
            }
            if (!passwordEncoder.matches(troca.senhaAtual(), usuario.getSenhaHash())) {
                throw new SenhaAtualIncorretaException();
            }
            aplicarSenha(usuario, novoHash, AlteracaoDaConta.SENHA_ALTERADA);
        });
        revogacao.esquecer(usuarioId);
        log.info("Senha trocada e sessoes encerradas: usuarioId={}", usuarioId);
    }

    // Consumir o link prova a posse do email (OWASP), então ele também confirma o email; e a conta pré-sequestrada por
    // quem cadastrou o email alheio volta ao dono com a senha nova (DECISOES.md §2, T5.2b, item 1).
    public void redefinirPorLink(String token, String novaSenha) {
        String novoHash = passwordEncoder.encode(novaSenha);
        Long usuarioId = transacao.execute(status -> {
            OffsetDateTime agora = OffsetDateTime.now(clock);
            Long dono = tokens.consumir(token, FinalidadeDoToken.REDEFINICAO_DE_SENHA, agora)
                    .orElseThrow(TokenDeContaInvalidoException::new);
            UsuarioEntity usuario = usuarioRepository.travarAtivo(dono).orElseThrow(TokenDeContaInvalidoException::new);
            AlteracaoDaConta alteracao = usuario.temSenha()
                    ? AlteracaoDaConta.SENHA_ALTERADA
                    : AlteracaoDaConta.SENHA_DEFINIDA;
            usuario.confirmarEmail(agora);
            aplicarSenha(usuario, novoHash, alteracao);
            return dono;
        });
        revogacao.esquecer(usuarioId);
        log.info("Senha redefinida pelo link e sessoes encerradas: usuarioId={}", usuarioId);
    }

    private void aplicarSenha(UsuarioEntity usuario, String novoHash, AlteracaoDaConta alteracao) {
        OffsetDateTime agora = OffsetDateTime.now(clock);
        usuario.substituirSenha(novoHash, agora);
        tokens.invalidarAbertos(usuario.getId(), FinalidadeDoToken.REDEFINICAO_DE_SENHA, agora);
        eventos.publishEvent(new ContaAlterada(usuario.getId(), usuario.getEmail(), alteracao));
    }
}
