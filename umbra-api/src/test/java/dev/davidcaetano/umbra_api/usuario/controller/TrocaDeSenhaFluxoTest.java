package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.comum.SenhasDeTeste;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class TrocaDeSenhaFluxoTest extends FluxoDeContaTestBase {

    private static final String NOVA_SENHA = "outra-senha-forte-do-teste";

    @Test
    void trocaDeveEncerrarTodasAsSessoesAvisarOEmailEValerNoLogin(CapturedOutput saida) throws Exception {
        cadastrar();
        String primeiraSessao = entrar(SenhasDeTeste.VALIDA);
        String sessaoAtual = entrar(SenhasDeTeste.VALIDA);

        trocar(sessaoAtual, SenhasDeTeste.VALIDA, NOVA_SENHA).andExpect(status().isNoContent());

        comToken(primeiraSessao, get("/usuarios/eu")).andExpect(status().isUnauthorized());
        comToken(sessaoAtual, get("/usuarios/eu")).andExpect(status().isUnauthorized());
        tentarEntrar(SenhasDeTeste.VALIDA).andExpect(status().isUnauthorized());
        esperarAte(() -> !tentarEntrarFalha(NOVA_SENHA));
        comToken(entrar(NOVA_SENHA), get("/usuarios/eu")).andExpect(status().isOk());

        esperarEmails(2);
        MimeMessage aviso = ultimoEmailPara(email);
        assertThat(aviso.getSubject()).isEqualTo("A senha da sua conta mudou");
        assertThat(texto(aviso.getContent())).doesNotContain("http");
        assertThat(saida.getAll()).doesNotContain(NOVA_SENHA).doesNotContain(SenhasDeTeste.VALIDA);
    }

    @Test
    void senhaAtualErradaDeveSerRecusadaNoCampoSemTrocar() throws Exception {
        cadastrar();
        String acesso = entrar(SenhasDeTeste.VALIDA);

        trocar(acesso, "senha-que-nao-e-a-da-conta", NOVA_SENHA)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value(TIPO_PARAMETRO_INVALIDO))
                .andExpect(jsonPath("$.erros[0].campo").value("senhaAtual"));

        comToken(acesso, get("/usuarios/eu")).andExpect(status().isOk());
        entrar(SenhasDeTeste.VALIDA);
    }

    @Test
    void novaSenhaAbaixoDoMinimoDeveSerRecusada() throws Exception {
        cadastrar();

        trocar(entrar(SenhasDeTeste.VALIDA), SenhasDeTeste.VALIDA, SenhasDeTeste.ABAIXO_DO_MINIMO)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[*].campo").value(hasItem("novaSenha")));
    }

    @Test
    void contaSemSenhaDeveResponder409() throws Exception {
        cadastrar();
        String acesso = entrar(SenhasDeTeste.VALIDA);
        jdbc.update("UPDATE usuario SET senha_hash = NULL, discord_id = 'discord-do-teste' WHERE email = ?", email);

        trocar(acesso, SenhasDeTeste.VALIDA, NOVA_SENHA).andExpect(status().isConflict());
    }

    private ResultActions trocar(String acesso, String senhaAtual, String novaSenha) throws Exception {
        return comToken(acesso, patch("/usuarios/eu/senha").contentType(MediaType.APPLICATION_JSON).content("""
                {"senhaAtual": "%s", "novaSenha": "%s"}
                """.formatted(senhaAtual, novaSenha)));
    }

    // O JWT novo precisa de iat depois do segundo marcado na troca; o login no mesmo segundo é recusado de propósito.
    private boolean tentarEntrarFalha(String senha) throws Exception {
        return tentarEntrar(senha).andReturn().getResponse().getStatus() != 200
                || comToken(entrar(senha), get("/usuarios/eu")).andReturn().getResponse().getStatus() != 200;
    }

    private static void esperarAte(Condicao condicao) throws Exception {
        long limite = System.currentTimeMillis() + 3_000;
        while (!condicao.atendida()) {
            if (System.currentTimeMillis() > limite) {
                throw new AssertionError("condição não atendida em 3 s");
            }
            Thread.sleep(100);
        }
    }

    @FunctionalInterface
    private interface Condicao {
        boolean atendida() throws Exception;
    }
}
