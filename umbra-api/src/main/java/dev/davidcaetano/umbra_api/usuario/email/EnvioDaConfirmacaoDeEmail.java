package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.EnvioDeEmail;
import dev.davidcaetano.umbra_api.comum.email.FalhaNoEnvioDeEmailException;
import dev.davidcaetano.umbra_api.comum.log.ContextoDeLog;
import dev.davidcaetano.umbra_api.usuario.service.ConfirmacaoDeEmailSolicitada;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

@Slf4j
@Component
public class EnvioDaConfirmacaoDeEmail {

    private final RedacaoDoEmailDeConfirmacao redacao;
    private final EnvioDeEmail envioDeEmail;
    private final Executor executor;

    @Autowired
    public EnvioDaConfirmacaoDeEmail(RedacaoDoEmailDeConfirmacao redacao, EnvioDeEmail envioDeEmail) {
        this(redacao, envioDeEmail, Executors.newVirtualThreadPerTaskExecutor());
    }

    EnvioDaConfirmacaoDeEmail(RedacaoDoEmailDeConfirmacao redacao, EnvioDeEmail envioDeEmail, Executor executor) {
        this.redacao = redacao;
        this.envioDeEmail = envioDeEmail;
        this.executor = executor;
    }

    // Depois do commit, para não mandar link de token que não foi gravado; fora da thread da requisição, para a
    // resposta não esperar o SMTP.
    @TransactionalEventListener
    public void enviar(ConfirmacaoDeEmailSolicitada solicitacao) {
        Map<String, String> contextoDoLog = ContextoDeLog.copiar();
        executor.execute(() -> ContextoDeLog.comContexto(contextoDoLog, () -> enviarAgora(solicitacao)));
    }

    private void enviarAgora(ConfirmacaoDeEmailSolicitada solicitacao) {
        try {
            envioDeEmail.enviar(solicitacao.email(), redacao.redigir(solicitacao.token()));
            log.info("Email de confirmacao enviado: usuarioId={}", solicitacao.usuarioId());
        } catch (FalhaNoEnvioDeEmailException e) {
            log.warn("Email de confirmacao falhou: usuarioId={} causa={}", solicitacao.usuarioId(),
                    e.getCause() == null ? e.getClass().getSimpleName() : e.getCause().getClass().getSimpleName());
        }
    }
}
