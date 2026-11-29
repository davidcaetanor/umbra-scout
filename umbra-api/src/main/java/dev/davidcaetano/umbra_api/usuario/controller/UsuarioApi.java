package dev.davidcaetano.umbra_api.usuario.controller;

import jakarta.servlet.http.HttpServletRequest;
import dev.davidcaetano.umbra_api.comum.openapi.RespostaDeErro;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import dev.davidcaetano.umbra_api.usuario.service.UsuarioAutenticado;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Usuário", description = "Conta do usuário do token.")
public interface UsuarioApi {

    @Operation(operationId = "buscarUsuarioAtual", summary = "Conta do usuário do token")
    @ApiResponse(responseCode = "200", description = "Conta ativa.")
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    UsuarioResponse eu(@Parameter(hidden = true) UsuarioAutenticado usuario);

    @Operation(operationId = "reenviarConfirmacaoDeEmail", summary = "Envia de novo o link de confirmação do email",
            description = "Só para o email da própria conta. O link anterior deixa de valer. Um pedido por minuto e "
                    + "cinco por dia por conta, além do limite por IP.")
    @ApiResponse(responseCode = "202", description = "Link enviado.")
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void reenviarConfirmacaoDeEmail(@Parameter(hidden = true) UsuarioAutenticado usuario,
                                    @Parameter(hidden = true) HttpServletRequest requisicao);
}
