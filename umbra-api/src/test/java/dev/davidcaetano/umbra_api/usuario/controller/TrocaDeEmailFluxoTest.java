package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.comum.SenhasDeTeste;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class TrocaDeEmailFluxoTest extends FluxoDeContaTestBase {

    private static final Pattern LINK =
            Pattern.compile("https://umbra\\.test/confirmar-troca-de-email#token=([A-Za-z0-9_-]{43})");

    private final String emailNovo = UUID.randomUUID() + "@umbra.dev";
    private final String outraConta = UUID.randomUUID() + "@umbra.dev";

    @AfterEach
    void limparContasExtras() {
        jdbc.update("DELETE FROM usuario WHERE email IN (?, ?)", emailNovo, outraConta);
    }

    @Test
    void emailSoMudaNoCliqueDoEnderecoNovoEncerraSessoesEAvisaOAntigo(CapturedOutput saida) throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);

        pedir(sessao, emailNovo, SenhasDeTeste.VALIDA).andExpect(status().isAccepted());
        String token = tokenDoEmailNovo();
        comToken(sessao, get("/usuarios/eu")).andExpect(jsonPath("$.email").value(email));

        confirmar(token).andExpect(status().isNoContent());

        String emailAntigo = email;
        email = emailNovo;
        comToken(sessao, get("/usuarios/eu")).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForObject("SELECT email_confirmado_em IS NOT NULL FROM usuario WHERE email = ?",
                Boolean.class, emailNovo)).isTrue();
        confirmar(token).andExpect(status().isBadRequest());
        esperarEmails(3);
        MimeMessage aviso = ultimoEmailPara(emailAntigo);
        assertThat(aviso.getSubject()).isEqualTo("O email da sua conta mudou");
        assertThat(texto(aviso.getContent())).doesNotContain("http").doesNotContain(emailNovo);
        assertThat(saida.getAll()).doesNotContain(token);
    }

    @Test
    void pedidoDeveExigirASenhaAtualEUmEmailNovoLivre() throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);
        jdbc.update("INSERT INTO usuario (email, senha_hash, nome_exibicao) VALUES (?, 'hash', 'Outra')", outraConta);

        pedir(sessao, emailNovo, "senha-que-nao-e-a-da-conta").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[0].campo").value("senhaAtual"));
        pedir(sessao, email.toUpperCase(), SenhasDeTeste.VALIDA).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[0].campo").value("novoEmail"));
        pedir(sessao, outraConta, SenhasDeTeste.VALIDA).andExpect(status().isConflict());
    }

    @Test
    void emailNovoTomadoAntesDoCliqueDeveResponder409SemTrocar() throws Exception {
        cadastrar();
        pedir(entrar(SenhasDeTeste.VALIDA), emailNovo, SenhasDeTeste.VALIDA).andExpect(status().isAccepted());
        String token = tokenDoEmailNovo();
        jdbc.update("INSERT INTO usuario (email, senha_hash, nome_exibicao) VALUES (?, 'hash', 'Outra')", emailNovo);

        confirmar(token).andExpect(status().isConflict());

        assertThat(jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email = ?", Long.class, email))
                .isEqualTo(1L);
    }

    @Test
    void segundoPedidoNoMesmoMinutoDeveResponder429() throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);

        pedir(sessao, emailNovo, SenhasDeTeste.VALIDA).andExpect(status().isAccepted());
        pedir(sessao, emailNovo, SenhasDeTeste.VALIDA).andExpect(status().isTooManyRequests());
    }

    @Test
    void contaSemSenhaDeveResponder409() throws Exception {
        cadastrar();
        String sessao = entrar(SenhasDeTeste.VALIDA);
        jdbc.update("UPDATE usuario SET senha_hash = NULL, discord_id = 'discord-do-teste' WHERE email = ?", email);

        pedir(sessao, emailNovo, SenhasDeTeste.VALIDA).andExpect(status().isConflict());
    }

    private String tokenDoEmailNovo() throws Exception {
        esperarEmails(2);
        MimeMessage link = ultimoEmailPara(emailNovo);
        assertThat(link.getSubject()).isEqualTo("Confirme o novo email da sua conta no Umbra");
        return tokenDoLink(link, LINK);
    }

    private ResultActions pedir(String sessao, String novoEmail, String senhaAtual) throws Exception {
        return comToken(sessao, post("/usuarios/eu/email").contentType(MediaType.APPLICATION_JSON).content("""
                {"novoEmail": "%s", "senhaAtual": "%s"}
                """.formatted(novoEmail, senhaAtual)));
    }

    private ResultActions confirmar(String token) throws Exception {
        return mockMvc.perform(post("/auth/email/troca/confirmar").contentType(MediaType.APPLICATION_JSON).content("""
                {"token": "%s"}
                """.formatted(token)));
    }
}
