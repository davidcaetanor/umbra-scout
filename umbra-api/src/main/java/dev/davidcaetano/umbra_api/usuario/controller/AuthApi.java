package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.usuario.dto.request.ConfirmacaoDeEmailRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.PedidoDeLinkRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.RedefinicaoDeSenhaRequest;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import dev.davidcaetano.umbra_api.comum.openapi.RespostaDeErro;
import dev.davidcaetano.umbra_api.usuario.dto.request.CadastroRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.LoginRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeCodigoRequest;
import dev.davidcaetano.umbra_api.usuario.dto.response.TokenResponse;
import dev.davidcaetano.umbra_api.usuario.dto.response.UsuarioResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Autenticação", description = "Cadastro, login por email e senha e login por provedor externo.")
@SecurityRequirements
public interface AuthApi {

    @Operation(operationId = "cadastrar", summary = "Cria conta com email e senha",
            description = "CEP opcional, aceito com ou sem máscara; a cidade vem do ViaCEP quando disponível.")
    @ApiResponse(responseCode = "201", description = "Conta criada.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    UsuarioResponse cadastrar(CadastroRequest cadastro, @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "entrar", summary = "Login por email e senha")
    @ApiResponse(responseCode = "200", description = "Token de acesso.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "401", ref = RespostaDeErro.REF_NAO_AUTENTICADO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    TokenResponse entrar(LoginRequest login, @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "trocarCodigoDeLoginExterno", summary = "Troca o código do login externo por token",
            description = "O código chega ao frontend no retorno de `/login/oauth2/code/{provedor}`, vale uma vez "
                    + "e expira em pouco tempo.")
    @ApiResponse(responseCode = "200", description = "Token de acesso.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "401", ref = RespostaDeErro.REF_NAO_AUTENTICADO)
    TokenResponse trocarCodigo(TrocaDeCodigoRequest troca);

    @Operation(operationId = "confirmarEmail", summary = "Confirma o email da conta pelo token do link",
            description = "O token chega no fragmento do link enviado por email, vale uma vez e vence no prazo. "
                    + "Token vencido, já usado, adulterado ou de email que a conta já não tem respondem o mesmo 400.")
    @ApiResponse(responseCode = "204", description = "Email confirmado.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void confirmarEmail(ConfirmacaoDeEmailRequest confirmacao, @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "confirmarTrocaDeEmail", summary = "Troca o email da conta pelo token do link",
            description = "O token chega no fragmento do link enviado ao email novo. Confirmar troca o email, marca o "
                    + "novo como confirmado, encerra todas as sessões e avisa o email antigo. Token recusado responde "
                    + "sempre o mesmo 400; email novo tomado por outra conta no meio do caminho, 409.")
    @ApiResponse(responseCode = "204", description = "Email trocado; entre com o email novo.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void confirmarTrocaDeEmail(ConfirmacaoDeEmailRequest confirmacao,
                               @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "excluirContaPorLink", summary = "Exclui a conta pelo token do link",
            description = "O token chega no fragmento do link enviado ao email da conta só Discord ou Google, vale uma "
                    + "vez e vence em 30 minutos. Token recusado responde sempre o mesmo 400.")
    @ApiResponse(responseCode = "204", description = "Conta excluída.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void excluirContaPorLink(ConfirmacaoDeEmailRequest confirmacao,
                             @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "esqueciASenha", summary = "Pede o link para criar uma senha nova",
            description = "Responde 202 com o mesmo corpo exista a conta ou não, para não revelar email cadastrado. "
                    + "Conta ativa recebe um link de uso único que vence em 30 minutos; conta só Discord ou Google "
                    + "recebe o link para criar a primeira senha. Pedidos acima do limite da conta são descartados "
                    + "em silêncio; o limite por IP responde 429.")
    @ApiResponse(responseCode = "202", description = "Pedido aceito.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void esqueciASenha(PedidoDeLinkRequest pedido, @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "redefinirSenha", summary = "Grava a senha nova pelo token do link",
            description = "O token chega no fragmento do link, vale uma vez e vence no prazo; recusa responde sempre o "
                    + "mesmo 400. A senha nova confirma o email, invalida os outros links e encerra todas as sessões.")
    @ApiResponse(responseCode = "204", description = "Senha gravada; entre com a senha nova.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void redefinirSenha(RedefinicaoDeSenhaRequest redefinicao, @Parameter(hidden = true) HttpServletRequest requisicao);
}
