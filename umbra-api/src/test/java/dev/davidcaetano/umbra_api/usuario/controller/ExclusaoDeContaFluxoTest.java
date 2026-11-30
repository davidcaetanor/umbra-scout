package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.comum.SenhasDeTeste;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class ExclusaoDeContaFluxoTest extends FluxoDeContaTestBase {

    private static final Pattern LINK = Pattern.compile("https://umbra\\.test/confirmar-exclusao#token=([A-Za-z0-9_-]{43})");

    @Test
    void contaComSenhaDeveSerExcluidaSoComASenhaCerta() throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);

        excluir(sessao, "senha-que-nao-e-a-da-conta").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[0].campo").value("senhaAtual"));
        assertThat(contasComOEmail()).isEqualTo(1L);

        Long id = jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", Long.class, email);
        excluir(sessao, SenhasDeTeste.VALIDA).andExpect(status().isNoContent());

        assertThat(contasComOEmail()).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM conta_excluida WHERE usuario_id = ?", Long.class, id))
                .isEqualTo(1L);
        comToken(sessao, get("/usuarios/eu")).andExpect(status().isNotFound());
        tentarEntrar(SenhasDeTeste.VALIDA).andExpect(status().isUnauthorized());
    }

    @Test
    void contaSoExternaDeveSerExcluidaPeloLinkUmaVezSo(CapturedOutput saida) throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);
        jdbc.update("UPDATE usuario SET senha_hash = NULL, discord_id = 'discord-do-teste' WHERE email = ?", email);

        excluir(sessao, SenhasDeTeste.VALIDA).andExpect(status().isConflict());
        pedirLink(sessao).andExpect(status().isAccepted());
        pedirLink(sessao).andExpect(status().isTooManyRequests());
        esperarEmails(2);
        MimeMessage link = ultimoEmailPara(email);
        assertThat(link.getSubject()).isEqualTo("Confirme a exclusão da sua conta no Umbra");
        String token = tokenDoLink(link, LINK);
        assertThat(contasComOEmail()).isEqualTo(1L);

        excluirPorLink(token).andExpect(status().isNoContent());

        assertThat(contasComOEmail()).isZero();
        excluirPorLink(token).andExpect(status().isBadRequest());
        assertThat(saida.getAll()).doesNotContain(token);
    }

    @Test
    void registroDeExclusaoAntigoDeveSerEsquecidoNaProximaExclusao() throws Exception {
        jdbc.update("INSERT INTO conta_excluida (usuario_id, excluida_em) VALUES (?, now() - interval '12 days')",
                -1L);
        cadastrar();

        excluir(entrar(SenhasDeTeste.VALIDA), SenhasDeTeste.VALIDA).andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT count(*) FROM conta_excluida WHERE usuario_id = -1", Long.class))
                .isZero();
    }

    @Test
    void contaComSenhaNaoDevePedirOLink() throws Exception {
        cadastrar();

        pedirLink(entrar(SenhasDeTeste.VALIDA)).andExpect(status().isConflict());
    }

    private long contasComOEmail() {
        return jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email = ?", Long.class, email);
    }

    private ResultActions excluir(String sessao, String senhaAtual) throws Exception {
        return comToken(sessao, delete("/usuarios/eu").contentType(MediaType.APPLICATION_JSON).content("""
                {"senhaAtual": "%s"}
                """.formatted(senhaAtual)));
    }

    private ResultActions pedirLink(String sessao) throws Exception {
        return comToken(sessao, post("/usuarios/eu/exclusao"));
    }

    private ResultActions excluirPorLink(String token) throws Exception {
        return mockMvc.perform(post("/auth/conta/excluir").contentType(MediaType.APPLICATION_JSON).content("""
                {"token": "%s"}
                """.formatted(token)));
    }
}
