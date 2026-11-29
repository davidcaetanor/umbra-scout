package dev.davidcaetano.umbra_api.usuario.controller;

import com.icegreen.greenmail.junit5.GreenMailExtension;
import com.icegreen.greenmail.util.ServerSetupTest;
import com.jayway.jsonpath.JsonPath;
import dev.davidcaetano.umbra_api.comum.IntegrationTestBase;
import dev.davidcaetano.umbra_api.comum.SenhasDeTeste;
import jakarta.mail.BodyPart;
import jakarta.mail.Multipart;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
abstract class FluxoDeContaTestBase extends IntegrationTestBase {

    protected static final String TIPO_PARAMETRO_INVALIDO = "https://umbra.dev/erros/parametro-invalido";
    private static final long ESPERA_DO_EMAIL_MS = 20_000;

    @RegisterExtension
    static final GreenMailExtension SMTP = new GreenMailExtension(ServerSetupTest.SMTP);

    @Autowired
    private WebApplicationContext contexto;

    @Autowired
    protected JdbcTemplate jdbc;

    protected MockMvc mockMvc;
    protected String email;

    @BeforeEach
    void prepararFluxo() {
        mockMvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        email = UUID.randomUUID() + "@umbra.dev";
    }

    @AfterEach
    void limparFluxo() {
        jdbc.update("DELETE FROM usuario WHERE email = ?", email);
    }

    protected void cadastrar(String senha) throws Exception {
        mockMvc.perform(post("/auth/cadastro").contentType(MediaType.APPLICATION_JSON).content("""
                        {"email": "%s", "senha": "%s", "nomeExibicao": "Pessoa"}
                        """.formatted(email, senha)))
                .andExpect(status().isCreated());
        esperarEmails(1);
    }

    protected void cadastrar() throws Exception {
        cadastrar(SenhasDeTeste.VALIDA);
    }

    protected ResultActions tentarEntrar(String senha) throws Exception {
        return mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "senha": "%s"}
                """.formatted(email, senha)));
    }

    protected String entrar(String senha) throws Exception {
        String resposta = tentarEntrar(senha).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(resposta, "$.token");
    }

    protected ResultActions comToken(String acesso, MockHttpServletRequestBuilder requisicao) throws Exception {
        return mockMvc.perform(requisicao.header(HttpHeaders.AUTHORIZATION, "Bearer " + acesso));
    }

    protected void esperarEmails(int total) {
        assertThat(SMTP.waitForIncomingEmail(ESPERA_DO_EMAIL_MS, total)).isTrue();
    }

    protected List<MimeMessage> emailsPara(String destino) {
        return Arrays.stream(SMTP.getReceivedMessages()).filter(recebido -> destinatario(recebido).equals(destino))
                .toList();
    }

    protected MimeMessage ultimoEmailPara(String destino) {
        List<MimeMessage> recebidos = emailsPara(destino);
        assertThat(recebidos).isNotEmpty();
        return recebidos.getLast();
    }

    protected static String tokenDoLink(MimeMessage mensagem, Pattern link) throws Exception {
        Matcher achado = link.matcher(texto(mensagem.getContent()));
        assertThat(achado.find()).as("link no texto do email").isTrue();
        return achado.group(1);
    }

    protected static String texto(Object conteudo) throws Exception {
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

    protected static String corpo(ResultActions resposta) throws Exception {
        return resposta.andReturn().getResponse().getContentAsString();
    }

    private static String destinatario(MimeMessage mensagem) {
        try {
            return mensagem.getAllRecipients()[0].toString();
        } catch (Exception e) {
            throw new AssertionError(e);
        }
    }
}
