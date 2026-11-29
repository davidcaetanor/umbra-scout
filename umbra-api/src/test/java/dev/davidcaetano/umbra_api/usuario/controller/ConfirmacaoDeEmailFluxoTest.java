package dev.davidcaetano.umbra_api.usuario.controller;

import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.ServerSetupTest;
import com.jayway.jsonpath.JsonPath;
import dev.davidcaetano.umbra_api.comum.IntegrationTestBase;
import jakarta.mail.BodyPart;
import jakarta.mail.Multipart;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Arrays;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "umbra.email.habilitado=true",
        "umbra.email.remetente=avisos@umbra.test",
        "umbra.email.url-do-front=https://umbra.test",
        "spring.mail.host=localhost",
        "spring.mail.port=3025",
        "spring.mail.properties.mail.smtp.auth=false",
        "spring.mail.properties.mail.smtp.starttls.enable=false",
        "spring.mail.properties.mail.smtp.starttls.required=false"
})
@ActiveProfiles("test")
@ExtendWith(OutputCaptureExtension.class)
class ConfirmacaoDeEmailFluxoTest extends IntegrationTestBase {

    private static final Pattern LINK = Pattern.compile(
            "https://umbra\\.test/confirmar-email#token=([A-Za-z0-9_-]{43})");
    private static final String TIPO_PARAMETRO_INVALIDO = "https://umbra.dev/erros/parametro-invalido";
    private static final long ESPERA_DO_EMAIL_MS = 20_000;

    @RegisterExtension
    static final GreenMailExtension SMTP = new GreenMailExtension(ServerSetupTest.SMTP);

    @Autowired
    private WebApplicationContext contexto;

    @Autowired
    private JdbcTemplate jdbc;

    private MockMvc mockMvc;
    private String email;

    @BeforeEach
    void preparar() {
        mockMvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        email = UUID.randomUUID() + "@umbra.dev";
    }

    @AfterEach
    void limpar() {
        jdbc.update("DELETE FROM usuario WHERE email = ?", email);
    }

    @Test
    void deveConfirmarPeloLinkDoEmailEDepoisRecusarOMesmoLink(CapturedOutput saida) throws Exception {
        String token = cadastrarEReceberToken();

        confirmar(token).andExpect(status().isNoContent());

        assertThat(emailConfirmado()).isTrue();
        mockMvc.perform(get("/usuarios/eu").header(HttpHeaders.AUTHORIZATION, "Bearer " + entrar()))
                .andExpect(jsonPath("$.emailConfirmado").value(true));
        confirmar(token).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value(TIPO_PARAMETRO_INVALIDO))
                .andExpect(jsonPath("$.detail").value("Link inválido ou vencido."));
        assertThat(saida.getAll()).doesNotContain(token);
    }

    @Test
    void deveRecusarTokenVencidoSemConfirmar() throws Exception {
        String token = cadastrarEReceberToken();
        jdbc.update("""
                UPDATE token_de_conta SET criado_em = now() - interval '25 hours', expira_em = now() - interval '1 hour'
                 WHERE usuario_id = (SELECT id FROM usuario WHERE email = ?)
                """, email);

        confirmar(token).andExpect(status().isBadRequest());

        assertThat(emailConfirmado()).isFalse();
    }

    @Test
    void deveRecusarTokenAdulteradoOuForaDoFormatoComAMesmaResposta() throws Exception {
        String token = cadastrarEReceberToken();
        String adulterado = (token.charAt(0) == 'A' ? 'B' : 'A') + token.substring(1);

        String corpoAdulterado = corpo(confirmar(adulterado).andExpect(status().isBadRequest()));
        String corpoForaDoFormato = corpo(confirmar("curto").andExpect(status().isBadRequest()));

        assertThat(corpoAdulterado).isEqualTo(corpoForaDoFormato);
        assertThat(emailConfirmado()).isFalse();
    }

    @Test
    void deveRecusarTokenEmitidoParaEmailQueAContaNaoTemMais() throws Exception {
        String token = cadastrarEReceberToken();
        String emailNovo = UUID.randomUUID() + "@umbra.dev";
        jdbc.update("UPDATE usuario SET email = ? WHERE email = ?", emailNovo, email);
        email = emailNovo;

        confirmar(token).andExpect(status().isBadRequest());

        assertThat(emailConfirmado()).isFalse();
    }

    @Test
    void reenvioDeveInvalidarOLinkAnteriorERespeitarOIntervalo() throws Exception {
        String primeiro = cadastrarEReceberToken();
        jdbc.update("""
                UPDATE token_de_conta SET criado_em = criado_em - interval '2 minutes'
                 WHERE usuario_id = (SELECT id FROM usuario WHERE email = ?)
                """, email);
        String acesso = entrar();

        reenviar(acesso).andExpect(status().isAccepted());
        String segundo = proximoToken(2);
        reenviar(acesso).andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER));

        confirmar(primeiro).andExpect(status().isBadRequest());
        confirmar(segundo).andExpect(status().isNoContent());
        reenviar(acesso).andExpect(status().isConflict());
    }

    @Test
    void reenvioDevePararNoQuintoLinkDoDia() throws Exception {
        cadastrarEReceberToken();
        jdbc.update("""
                INSERT INTO token_de_conta (usuario_id, finalidade, email, token_hash, criado_em, expira_em)
                SELECT u.id, 'CONFIRMACAO_DE_EMAIL', u.email, md5(random()::text) || md5(random()::text),
                       now() - (n || ' hours')::interval, now() + interval '1 hour'
                  FROM usuario u, generate_series(2, 5) n
                 WHERE u.email = ?
                """, email);
        jdbc.update("""
                UPDATE token_de_conta SET criado_em = now() - interval '6 hours'
                 WHERE usuario_id = (SELECT id FROM usuario WHERE email = ?) AND criado_em > now() - interval '1 hour'
                """, email);

        reenviar(entrar()).andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER));
    }

    private String cadastrarEReceberToken() throws Exception {
        mockMvc.perform(post("/auth/cadastro").contentType(MediaType.APPLICATION_JSON).content("""
                        {"email": "%s", "senha": "senha-forte-do-teste", "nomeExibicao": "Pessoa"}
                        """.formatted(email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.emailConfirmado").value(false));
        return proximoToken(1);
    }

    private String proximoToken(int emailsEsperados) throws Exception {
        assertThat(SMTP.waitForIncomingEmail(ESPERA_DO_EMAIL_MS, emailsEsperados)).isTrue();
        MimeMessage[] recebidos = Arrays.stream(SMTP.getReceivedMessages())
                .filter(recebido -> destinatario(recebido).equals(email))
                .toArray(MimeMessage[]::new);
        MimeMessage ultimo = recebidos[recebidos.length - 1];
        assertThat(ultimo.getSubject()).isEqualTo("Confirme seu email no Umbra");

        Matcher link = LINK.matcher(texto(ultimo.getContent()));
        assertThat(link.find()).as("link de confirmação no texto do email").isTrue();
        return link.group(1);
    }

    private String entrar() throws Exception {
        String resposta = mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                        {"email": "%s", "senha": "senha-forte-do-teste"}
                        """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resposta, "$.token");
    }

    private ResultActions confirmar(String token) throws Exception {
        return mockMvc.perform(post("/auth/email/confirmar").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"token": "%s"}
                        """.formatted(token)));
    }

    private ResultActions reenviar(String acesso) throws Exception {
        return mockMvc.perform(post("/usuarios/eu/confirmacao-de-email")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + acesso));
    }

    private boolean emailConfirmado() {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT email_confirmado_em IS NOT NULL FROM usuario WHERE email = ?", Boolean.class, email));
    }

    private static String corpo(ResultActions resposta) throws Exception {
        return resposta.andReturn().getResponse().getContentAsString();
    }

    private static String destinatario(MimeMessage mensagem) {
        try {
            return mensagem.getAllRecipients()[0].toString();
        } catch (Exception e) {
            throw new AssertionError(e);
        }
    }

    private static String texto(Object conteudo) throws Exception {
        if (conteudo instanceof String texto) {
            return texto;
        }
        StringBuilder partes = new StringBuilder();
        Multipart multipart = (Multipart) conteudo;
        for (int i = 0; i < multipart.getCount(); i++) {
            BodyPart parte = multipart.getBodyPart(i);
            if (parte.isMimeType("text/plain") || parte.isMimeType("multipart/*")) {
                partes.append(texto(parte.getContent()));
            }
        }
        return partes.toString();
    }
}
