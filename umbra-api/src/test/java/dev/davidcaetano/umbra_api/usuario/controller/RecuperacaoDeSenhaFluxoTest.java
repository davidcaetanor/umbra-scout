package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.comum.SenhasDeTeste;
import jakarta.mail.internet.MimeMessage;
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
class RecuperacaoDeSenhaFluxoTest extends FluxoDeContaTestBase {

    private static final Pattern LINK = Pattern.compile("https://umbra\\.test/redefinir-senha#token=([A-Za-z0-9_-]{43})");
    private static final String NOVA_SENHA = "senha-nova-pelo-link-do-teste";

    @Test
    void linkDeveRedefinirUmaVezEncerrarSessoesEAvisar(CapturedOutput saida) throws Exception {
        cadastrar();
        String sessaoAntiga = entrar(SenhasDeTeste.VALIDA);

        esqueci(email).andExpect(status().isAccepted());
        String token = tokenDoProximoEmail(2, "Redefina sua senha no Umbra");

        redefinir(token, NOVA_SENHA).andExpect(status().isNoContent());

        comToken(sessaoAntiga, get("/usuarios/eu")).andExpect(status().isUnauthorized());
        tentarEntrar(SenhasDeTeste.VALIDA).andExpect(status().isUnauthorized());
        redefinir(token, "mais-uma-senha-do-teste").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Link inválido ou vencido."));
        esperarEmails(3);
        assertThat(ultimoEmailPara(email).getSubject()).isEqualTo("A senha da sua conta mudou");
        assertThat(saida.getAll()).doesNotContain(token).doesNotContain(NOVA_SENHA);
    }

    @Test
    void pedidoDeveResponderIgualParaEmailExistenteEInexistenteSemEnviarAoInexistente() throws Exception {
        cadastrar();
        String inexistente = UUID.randomUUID() + "@umbra.dev";

        String existe = corpo(esqueci(email).andExpect(status().isAccepted()));
        String naoExiste = corpo(esqueci(inexistente).andExpect(status().isAccepted()));

        assertThat(naoExiste).isEqualTo(existe);
        esperarEmails(2);
        assertThat(emailsPara(inexistente)).isEmpty();
    }

    @Test
    void segundoPedidoNoMesmoMinutoDeveResponderIgualSemEnviarOutroLink() throws Exception {
        cadastrar();

        esqueci(email).andExpect(status().isAccepted());
        esqueci(email).andExpect(status().isAccepted());

        esperarEmails(2);
        Thread.sleep(500);
        assertThat(emailsPara(email)).hasSize(2);
    }

    @Test
    void linkVencidoDeveSerRecusadoSemTrocarASenha() throws Exception {
        cadastrar();
        esqueci(email).andExpect(status().isAccepted());
        String token = tokenDoProximoEmail(2, "Redefina sua senha no Umbra");
        jdbc.update("""
                UPDATE token_de_conta SET criado_em = now() - interval '2 hours', expira_em = now() - interval '1 hour'
                 WHERE usuario_id = (SELECT id FROM usuario WHERE email = ?)
                """, email);

        redefinir(token, NOVA_SENHA).andExpect(status().isBadRequest());

        entrar(SenhasDeTeste.VALIDA);
    }

    @Test
    void redefinicaoDeveConfirmarOEmailDaContaAindaNaoConfirmada() throws Exception {
        cadastrar();
        esqueci(email).andExpect(status().isAccepted());

        redefinir(tokenDoProximoEmail(2, "Redefina sua senha no Umbra"), NOVA_SENHA)
                .andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT email_confirmado_em IS NOT NULL FROM usuario WHERE email = ?",
                Boolean.class, email)).isTrue();
    }

    @Test
    void contaSoExternaDeveReceberOLinkParaCriarASenha() throws Exception {
        cadastrar();
        jdbc.update("UPDATE usuario SET senha_hash = NULL, discord_id = 'discord-do-teste' WHERE email = ?", email);

        esqueci(email).andExpect(status().isAccepted());
        redefinir(tokenDoProximoEmail(2, "Crie uma senha no Umbra"), NOVA_SENHA).andExpect(status().isNoContent());

        esperarEmails(3);
        assertThat(ultimoEmailPara(email).getSubject()).isEqualTo("Sua conta ganhou uma senha");
    }

    @Test
    void novaSenhaAbaixoDoMinimoDeveSerRecusadaSemGastarOLink() throws Exception {
        cadastrar();
        esqueci(email).andExpect(status().isAccepted());
        String token = tokenDoProximoEmail(2, "Redefina sua senha no Umbra");

        redefinir(token, SenhasDeTeste.ABAIXO_DO_MINIMO).andExpect(status().isBadRequest());

        redefinir(token, NOVA_SENHA).andExpect(status().isNoContent());
    }

    @Test
    void contaSoExternaDevePedirODefinicaoNaSessaoEReceberOLink() throws Exception {
        cadastrar();
        String acesso = entrar(SenhasDeTeste.VALIDA);
        jdbc.update("UPDATE usuario SET senha_hash = NULL, discord_id = 'discord-do-teste' WHERE email = ?", email);

        pedirDefinicao(acesso).andExpect(status().isAccepted());
        pedirDefinicao(acesso).andExpect(status().isTooManyRequests());

        redefinir(tokenDoProximoEmail(2, "Crie uma senha no Umbra"), NOVA_SENHA).andExpect(status().isNoContent());
        tentarEntrar(SenhasDeTeste.VALIDA).andExpect(status().isUnauthorized());
    }

    @Test
    void contaComSenhaNaoDevePedirDefinicao() throws Exception {
        cadastrar();

        pedirDefinicao(entrar(SenhasDeTeste.VALIDA)).andExpect(status().isConflict());
    }

    private ResultActions pedirDefinicao(String acesso) throws Exception {
        return comToken(acesso, post("/usuarios/eu/senha/definicao"));
    }

    private String tokenDoProximoEmail(int total, String assunto) throws Exception {
        esperarEmails(total);
        MimeMessage ultimo = ultimoEmailPara(email);
        assertThat(ultimo.getSubject()).isEqualTo(assunto);
        return tokenDoLink(ultimo, LINK);
    }

    private ResultActions esqueci(String destino) throws Exception {
        return mockMvc.perform(post("/auth/senha/esqueci").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s"}
                """.formatted(destino)));
    }

    private ResultActions redefinir(String token, String novaSenha) throws Exception {
        return mockMvc.perform(post("/auth/senha/redefinir").contentType(MediaType.APPLICATION_JSON).content("""
                {"token": "%s", "novaSenha": "%s"}
                """.formatted(token, novaSenha)));
    }
}
