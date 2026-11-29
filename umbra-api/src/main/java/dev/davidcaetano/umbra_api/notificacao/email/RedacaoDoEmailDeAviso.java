package dev.davidcaetano.umbra_api.notificacao.email;

import dev.davidcaetano.umbra_api.comum.email.EmailProperties;
import dev.davidcaetano.umbra_api.comum.email.ImagemEmbutida;
import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.notificacao.ItemDoEmail;
import dev.davidcaetano.umbra_api.notificacao.LoteDoEmail;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.thymeleaf.ITemplateEngine;
import org.thymeleaf.context.Context;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Component
@ConditionalOnProperty(prefix = "umbra.notificacao", name = "envio-habilitado", havingValue = "true")
public class RedacaoDoEmailDeAviso {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final DateTimeFormatter HORARIO = DateTimeFormatter.ofPattern("HH:mm");
    private static final String MODELO_HTML = "aviso-de-alvo.html";
    private static final String MODELO_TEXTO = "aviso-de-alvo.txt";
    private static final int TETO_DO_NOME = 90;
    private static final ImagemEmbutida RETRATO = new ImagemEmbutida("retrato",
            new ClassPathResource("templates/email/umbra-feliz-128.png"), MediaType.IMAGE_PNG_VALUE);
    private static final String RETICENCIAS = "...";

    private final ITemplateEngine motor;
    private final String urlDoFront;

    public RedacaoDoEmailDeAviso(ITemplateEngine motorDoEmail, EmailProperties email) {
        this.motor = motorDoEmail;
        this.urlDoFront = email.urlDoFront();
    }

    public MensagemDeEmail redigir(LoteDoEmail lote, ZonedDateTime conferidoEm) {
        String titulo = titulo(lote.totalDeAlvos());

        Context contexto = new Context(PT_BR);
        contexto.setVariable("titulo", titulo);
        contexto.setVariable("previa", previa(lote));
        contexto.setVariable("itens", lote.itens().stream().map(this::paraLinha).toList());
        contexto.setVariable("restantes", lote.restantes());
        contexto.setVariable("horario", HORARIO.format(conferidoEm));
        contexto.setVariable("urlMonitoramentos", urlDoFront + "/monitoramentos");

        return new MensagemDeEmail(titulo, motor.process(MODELO_HTML, contexto), motor.process(MODELO_TEXTO, contexto),
                List.of(RETRATO));
    }

    private LinhaDoEmail paraLinha(ItemDoEmail item) {
        return new LinhaDoEmail(abreviar(item.nome()), urlDoFront + "/catalogo/" + item.produtoId(), reais(item.precoCentavos()),
                item.loja(), reais(item.precoAlvoCentavos()), item.outrasLojas(), item.baixouDeNovo());
    }

    private static String titulo(int alvos) {
        return alvos == 1 ? "1 alvo atingido" : alvos + " alvos atingidos";
    }

    private static String previa(LoteDoEmail lote) {
        ItemDoEmail primeiro = lote.itens().getFirst();
        String previa = abreviar(primeiro.nome()) + " por " + reais(primeiro.precoCentavos()) + " na " + primeiro.loja();
        int outros = lote.totalDeAlvos() - 1;
        return outros == 0 ? previa : previa + ", e mais " + outros;
    }

    private static String abreviar(String nome) {
        String limpo = nome.strip();
        if (limpo.codePointCount(0, limpo.length()) <= TETO_DO_NOME) {
            return limpo;
        }
        int corte = limpo.offsetByCodePoints(0, TETO_DO_NOME - RETICENCIAS.length());
        return limpo.substring(0, corte).stripTrailing() + RETICENCIAS;
    }

    private static String reais(long centavos) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(BigDecimal.valueOf(centavos, 2)).replace('\u00a0', ' ');
    }
}
