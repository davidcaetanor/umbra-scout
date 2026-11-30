package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.usuario.dto.request.ConfirmacaoDeEmailRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.PedidoDeLinkRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.RedefinicaoDeSenhaRequest;
import dev.davidcaetano.umbra_api.usuario.service.ConfirmacaoDeEmailService;
import dev.davidcaetano.umbra_api.usuario.service.CredenciaisDaContaService;
import dev.davidcaetano.umbra_api.usuario.service.ExclusaoDeContaService;
import dev.davidcaetano.umbra_api.usuario.service.RecuperacaoDeSenhaService;
import dev.davidcaetano.umbra_api.usuario.service.TrocaDeEmailService;
import dev.davidcaetano.umbra_api.usuario.service.LimitesDaConta;
import jakarta.servlet.http.HttpServletRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.CadastroRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.LoginRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeCodigoRequest;
import dev.davidcaetano.umbra_api.usuario.dto.response.TokenResponse;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.service.AuthService;
import dev.davidcaetano.umbra_api.usuario.service.LoginExternoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController implements AuthApi {

    private final AuthService authService;
    private final LoginExternoService loginExternoService;
    private final ConfirmacaoDeEmailService confirmacaoDeEmail;
    private final LimitesDaConta limites;
    private final RecuperacaoDeSenhaService recuperacaoDeSenha;
    private final CredenciaisDaContaService credenciais;
    private final TrocaDeEmailService trocaDeEmail;
    private final ExclusaoDeContaService exclusaoDeConta;

    @Override
    @PostMapping("/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse cadastrar(@Valid @RequestBody CadastroRequest cadastro, HttpServletRequest requisicao) {
        limites.exigirCadastro(requisicao.getRemoteAddr());
        return authService.cadastrar(cadastro);
    }

    @Override
    @PostMapping("/login")
    public TokenResponse entrar(@Valid @RequestBody LoginRequest login, HttpServletRequest requisicao) {
        limites.exigirVerificacaoDeSenha(requisicao.getRemoteAddr());
        return authService.entrar(login);
    }

    @Override
    @PostMapping("/oauth2/token")
    public TokenResponse trocarCodigo(@Valid @RequestBody TrocaDeCodigoRequest troca) {
        return loginExternoService.trocar(troca.codigo());
    }

    @Override
    @PostMapping("/email/confirmar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmarEmail(@Valid @RequestBody ConfirmacaoDeEmailRequest confirmacao,
                               HttpServletRequest requisicao) {
        limites.exigirConfirmacao(requisicao.getRemoteAddr());
        confirmacaoDeEmail.confirmar(confirmacao.token());
    }

    @Override
    @PostMapping("/email/troca/confirmar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmarTrocaDeEmail(@Valid @RequestBody ConfirmacaoDeEmailRequest confirmacao,
                                      HttpServletRequest requisicao) {
        limites.exigirUsoDeLink(requisicao.getRemoteAddr());
        trocaDeEmail.confirmar(confirmacao.token());
    }

    @Override
    @PostMapping("/conta/excluir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirContaPorLink(@Valid @RequestBody ConfirmacaoDeEmailRequest confirmacao,
                                    HttpServletRequest requisicao) {
        limites.exigirUsoDeLink(requisicao.getRemoteAddr());
        exclusaoDeConta.excluirPorLink(confirmacao.token());
    }

    @Override
    @PostMapping("/senha/esqueci")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void esqueciASenha(@Valid @RequestBody PedidoDeLinkRequest pedido, HttpServletRequest requisicao) {
        limites.exigirPedidoDeLink(requisicao.getRemoteAddr());
        recuperacaoDeSenha.solicitar(pedido.email());
    }

    @Override
    @PostMapping("/senha/redefinir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void redefinirSenha(@Valid @RequestBody RedefinicaoDeSenhaRequest redefinicao,
                               HttpServletRequest requisicao) {
        limites.exigirUsoDeLink(requisicao.getRemoteAddr());
        credenciais.redefinirPorLink(redefinicao.token(), redefinicao.novaSenha());
    }
}
