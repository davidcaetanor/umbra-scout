package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.UsuarioNaoEncontradoException;
import dev.davidcaetano.umbra_api.usuario.dto.request.DadosDaContaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.mapper.UsuarioMapper;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.OffsetDateTime;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioMapper usuarioMapper;
    private final RegiaoPorCep regiaoPorCep;
    private final TransactionTemplate transacao;
    private final Clock clock;

    public UsuarioService(UsuarioRepository usuarioRepository, UsuarioMapper usuarioMapper, RegiaoPorCep regiaoPorCep,
                          TransactionTemplate transacao, Clock clock) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioMapper = usuarioMapper;
        this.regiaoPorCep = regiaoPorCep;
        this.transacao = transacao;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public UsuarioResponse buscar(UsuarioAutenticado usuario) {
        return usuarioRepository.findByIdAndAtivoTrue(usuario.id())
                .map(usuarioMapper::paraResponse)
                .orElseThrow(UsuarioNaoEncontradoException::new);
    }

    public UsuarioResponse atualizarDados(UsuarioAutenticado usuario, DadosDaContaRequest dados) {
        EnderecoInformado endereco = regiaoPorCep.resolver(dados.cep());
        return transacao.execute(status -> {
            UsuarioEntity conta = usuarioRepository.findByIdAndAtivoTrue(usuario.id())
                    .orElseThrow(UsuarioNaoEncontradoException::new);
            conta.renomear(dados.nomeExibicao(), OffsetDateTime.now(clock));
            endereco.aplicarEm(conta);
            return usuarioMapper.paraResponse(conta);
        });
    }
}
