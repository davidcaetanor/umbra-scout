package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.usuario.dto.request.DadosDaContaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.ExclusaoDeContaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeEmailRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeSenhaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.service.ConfirmacaoDeEmailService;
import dev.davidcaetano.umbra_api.usuario.service.CredenciaisDaContaService;
import dev.davidcaetano.umbra_api.usuario.service.ExclusaoDeContaService;
import dev.davidcaetano.umbra_api.usuario.service.LimitesDaConta;
import dev.davidcaetano.umbra_api.usuario.service.RecuperacaoDeSenhaService;
import dev.davidcaetano.umbra_api.usuario.service.TrocaDeEmailService;
import dev.davidcaetano.umbra_api.usuario.service.UsuarioAutenticado;
import dev.davidcaetano.umbra_api.usuario.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/usuarios")
@RequiredArgsConstructor
public class UsuarioController implements UsuarioApi {

    private final UsuarioService usuarioService;
    private final CredenciaisDaContaService credenciais;
    private final RecuperacaoDeSenhaService recuperacaoDeSenha;
    private final TrocaDeEmailService trocaDeEmail;
    private final ExclusaoDeContaService exclusaoDeConta;
    private final ConfirmacaoDeEmailService confirmacaoDeEmail;
    private final LimitesDaConta limites;

    @Override
    @GetMapping("/eu")
    public UsuarioResponse eu(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return usuarioService.buscar(usuario);
    }

    @Override
    @PatchMapping("/eu")
    public UsuarioResponse atualizarDados(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                          @Valid @RequestBody DadosDaContaRequest dados) {
        return usuarioService.atualizarDados(usuario, dados);
    }

    @Override
    @PatchMapping("/eu/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void trocarSenha(@AuthenticationPrincipal UsuarioAutenticado usuario,
                            @Valid @RequestBody TrocaDeSenhaRequest troca, HttpServletRequest requisicao) {
        limites.exigirVerificacaoDeSenha(requisicao.getRemoteAddr());
        credenciais.trocarSenha(usuario.id(), troca);
    }

    @Override
    @PostMapping("/eu/senha/definicao")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void pedirDefinicaoDeSenha(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                      HttpServletRequest requisicao) {
        limites.exigirPedidoDeLink(requisicao.getRemoteAddr());
        recuperacaoDeSenha.solicitarDefinicao(usuario.id());
    }

    @Override
    @PostMapping("/eu/email")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void pedirTrocaDeEmail(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                  @Valid @RequestBody TrocaDeEmailRequest troca, HttpServletRequest requisicao) {
        limites.exigirPedidoDeLink(requisicao.getRemoteAddr());
        trocaDeEmail.solicitar(usuario.id(), troca);
    }

    @Override
    @DeleteMapping("/eu")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirConta(@AuthenticationPrincipal UsuarioAutenticado usuario,
                             @Valid @RequestBody ExclusaoDeContaRequest exclusao, HttpServletRequest requisicao) {
        limites.exigirVerificacaoDeSenha(requisicao.getRemoteAddr());
        exclusaoDeConta.excluirComSenha(usuario.id(), exclusao.senhaAtual());
    }

    @Override
    @PostMapping("/eu/exclusao")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void pedirExclusaoPorLink(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                     HttpServletRequest requisicao) {
        limites.exigirPedidoDeLink(requisicao.getRemoteAddr());
        exclusaoDeConta.solicitarLink(usuario.id());
    }

    @Override
    @PostMapping("/eu/confirmacao-de-email")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void reenviarConfirmacaoDeEmail(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                           HttpServletRequest requisicao) {
        limites.exigirReenvio(requisicao.getRemoteAddr());
        confirmacaoDeEmail.reenviar(usuario.id());
    }
}
