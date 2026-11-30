package dev.davidcaetano.umbra_api.usuario.controller;

import jakarta.servlet.http.HttpServletRequest;
import dev.davidcaetano.umbra_api.comum.openapi.RespostaDeErro;
import dev.davidcaetano.umbra_api.usuario.dto.request.DadosDaContaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.ExclusaoDeContaRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeEmailRequest;
import dev.davidcaetano.umbra_api.usuario.dto.request.TrocaDeSenhaRequest;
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

    @Operation(operationId = "atualizarDadosDaConta", summary = "Altera o nome e o CEP da conta",
            description = "O CEP passa pelo mesmo enriquecimento do cadastro; CEP não encontrado ou ViaCEP fora do ar "
                    + "gravam o CEP sem cidade e UF. CEP ausente, nulo ou vazio remove CEP, cidade e UF.")
    @ApiResponse(responseCode = "200", description = "Dados alterados.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    UsuarioResponse atualizarDados(@Parameter(hidden = true) UsuarioAutenticado usuario, DadosDaContaRequest dados);

    @Operation(operationId = "trocarSenha", summary = "Troca a senha de quem já tem senha",
            description = "Exige a senha atual. Encerra todas as sessões da conta, inclusive a desta requisição, e "
                    + "avisa o email da conta. Senha atual errada responde 400 com erro no campo `senhaAtual`.")
    @ApiResponse(responseCode = "204", description = "Senha trocada; entre de novo com a senha nova.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void trocarSenha(@Parameter(hidden = true) UsuarioAutenticado usuario, TrocaDeSenhaRequest troca,
                     @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "pedirDefinicaoDeSenha", summary = "Envia o link para a conta só Discord ou Google criar senha",
            description = "A senha nunca é criada direto pela sessão: o link vai ao email da conta, vale uma vez e vence "
                    + "em 30 minutos. Um pedido por minuto e cinco por dia por conta, além do limite por IP.")
    @ApiResponse(responseCode = "202", description = "Link enviado.")
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void pedirDefinicaoDeSenha(@Parameter(hidden = true) UsuarioAutenticado usuario,
                               @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "pedirTrocaDeEmail", summary = "Envia o link de confirmação ao email novo",
            description = "Exige a senha atual. O email só muda depois do clique no link enviado ao endereço novo, "
                    + "que vence em 1 hora. Email já usado por outra conta responde 409; senha atual errada, 400 no "
                    + "campo `senhaAtual`; conta só Discord ou Google, 409 até criar uma senha.")
    @ApiResponse(responseCode = "202", description = "Link enviado ao email novo.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void pedirTrocaDeEmail(@Parameter(hidden = true) UsuarioAutenticado usuario, TrocaDeEmailRequest troca,
                           @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "excluirConta", summary = "Exclui a conta de quem tem senha",
            description = "Exige a senha atual. Apaga a conta, o CEP, os monitoramentos e os avisos, e não dá para "
                    + "desfazer. Conta só Discord ou Google responde 409 e usa o pedido de exclusão por link.")
    @ApiResponse(responseCode = "204", description = "Conta excluída.")
    @ApiResponse(responseCode = "400", ref = RespostaDeErro.REF_PARAMETRO_INVALIDO)
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void excluirConta(@Parameter(hidden = true) UsuarioAutenticado usuario, ExclusaoDeContaRequest exclusao,
                      @Parameter(hidden = true) HttpServletRequest requisicao);

    @Operation(operationId = "pedirExclusaoPorLink", summary = "Envia o link de exclusão à conta só Discord ou Google",
            description = "A exclusão acontece no clique do link enviado ao email da conta, que vence em 30 minutos. "
                    + "Conta com senha responde 409 e exclui com a senha atual.")
    @ApiResponse(responseCode = "202", description = "Link enviado.")
    @ApiResponse(responseCode = "404", ref = RespostaDeErro.REF_NAO_ENCONTRADO)
    @ApiResponse(responseCode = "409", ref = RespostaDeErro.REF_EM_CONFLITO)
    @ApiResponse(responseCode = "429", ref = RespostaDeErro.REF_MUITAS_TENTATIVAS)
    void pedirExclusaoPorLink(@Parameter(hidden = true) UsuarioAutenticado usuario,
                              @Parameter(hidden = true) HttpServletRequest requisicao);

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
