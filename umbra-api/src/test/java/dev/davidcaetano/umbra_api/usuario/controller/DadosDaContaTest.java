package dev.davidcaetano.umbra_api.usuario.controller;

import dev.davidcaetano.umbra_api.comum.WireMockIntegrationTestBase;
import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;
import dev.davidcaetano.umbra_api.usuario.repository.UsuarioRepository;
import dev.davidcaetano.umbra_api.usuario.service.JwtService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.time.OffsetDateTime;
import java.util.Map;

import static com.github.tomakehurst.wiremock.client.WireMock.get;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
class DadosDaContaTest extends WireMockIntegrationTestBase {

    private static final String CEP = "01310100";

    @Autowired
    private WebApplicationContext contexto;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private MockMvc mockMvc;
    private Long usuarioId;

    @BeforeEach
    void preparar() {
        mockMvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        UsuarioEntity usuario = UsuarioEntity.comSenha("dados@exemplo.com", "hash", "Nome Antigo",
                OffsetDateTime.parse("2026-11-01T12:00:00-03:00"));
        usuario.informarCepComRegiao("04538132", "São Paulo", "SP");
        usuarioId = usuarioRepository.saveAndFlush(usuario).getId();
    }

    @Test
    void nomeECepComMascara_devemSerGravadosComARegiaoDoViaCep() throws Exception {
        WIREMOCK.stubFor(get(urlEqualTo("/ws/" + CEP + "/json/"))
                .willReturn(okJson(fixture("wiremock/viacep/ws-01310100-json.json"))));

        atualizar("""
                {"nomeExibicao": "  Nome Novo  ", "cep": "01310-100"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nomeExibicao").value("Nome Novo"))
                .andExpect(jsonPath("$.cep").value(CEP))
                .andExpect(jsonPath("$.cidade").value("São Paulo"))
                .andExpect(jsonPath("$.uf").value("SP"))
                .andExpect(jsonPath("$.temSenha").value(true));

        assertThat(linha()).containsEntry("nome_exibicao", "Nome Novo").containsEntry("cep", CEP);
    }

    @Test
    void cepNuloOuVazio_deveRemoverCepCidadeEUf() throws Exception {
        atualizar("""
                {"nomeExibicao": "Nome Antigo", "cep": ""}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cep").value(nullValue()));

        assertThat(linha()).containsEntry("cep", null).containsEntry("cidade", null).containsEntry("uf", null);
    }

    @Test
    void cepQueOViaCepNaoConhece_deveSerGravadoSemRegiao() throws Exception {
        WIREMOCK.stubFor(get(urlEqualTo("/ws/99999999/json/"))
                .willReturn(okJson(fixture("wiremock/viacep/ws-99999999-json.json"))));

        atualizar("""
                {"nomeExibicao": "Nome Antigo", "cep": "99999999"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cep").value("99999999"))
                .andExpect(jsonPath("$.cidade").value(nullValue()));
    }

    @Test
    void nomeEmBrancoOuCepMalFormado_deveResponder400SemGravar() throws Exception {
        atualizar("""
                {"nomeExibicao": "  ", "cep": "0131"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros[*].campo").value(hasItem("nomeExibicao")))
                .andExpect(jsonPath("$.erros[*].campo").value(hasItem("cep")));

        assertThat(linha()).containsEntry("nome_exibicao", "Nome Antigo").containsEntry("cep", "04538132");
    }

    @Test
    void semToken_deveResponder401() throws Exception {
        mockMvc.perform(patch("/usuarios/eu").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nomeExibicao\": \"Invasor\"}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions atualizar(String corpo) throws Exception {
        return mockMvc.perform(patch("/usuarios/eu")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwtService.emitir(usuarioId).valor())
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private Map<String, Object> linha() {
        entityManager.flush();
        return jdbc.queryForMap("SELECT nome_exibicao, cep, cidade, uf FROM usuario WHERE id = ?", usuarioId);
    }
}
