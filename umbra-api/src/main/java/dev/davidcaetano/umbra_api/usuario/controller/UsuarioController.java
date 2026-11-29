package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.usuario.service.ConfirmacaoDeEmailService;
import dev.davidcaetano.umbra_api.usuario.service.LimitesDaConta;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.service.UsuarioAutenticado;
import dev.davidcaetano.umbra_api.usuario.service.UsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/usuarios")
@RequiredArgsConstructor
public class UsuarioController implements UsuarioApi {

    private final UsuarioService usuarioService;
    private final ConfirmacaoDeEmailService confirmacaoDeEmail;
    private final LimitesDaConta limites;

    @Override
    @GetMapping("/eu")
    public UsuarioResponse eu(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return usuarioService.buscar(usuario);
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
