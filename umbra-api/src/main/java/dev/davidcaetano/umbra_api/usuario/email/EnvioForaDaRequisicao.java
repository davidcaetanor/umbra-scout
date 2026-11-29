package dev.davidcaetano.umbra_api.usuario.email;

import dev.davidcaetano.umbra_api.comum.email.EnvioDeEmail;
import dev.davidcaetano.umbra_api.comum.email.FalhaNoEnvioDeEmailException;
import dev.davidcaetano.umbra_api.comum.email.MensagemDeEmail;
import dev.davidcaetano.umbra_api.comum.log.ContextoDeLog;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

@Slf4j
@Component
public class EnvioForaDaRequisicao {

    private final EnvioDeEmail envioDeEmail;
    private final Executor executor;

    @Autowired
    public EnvioForaDaRequisicao(EnvioDeEmail envioDeEmail) {
        this(envioDeEmail, Executors.newVirtualThreadPerTaskExecutor());
    }

    EnvioForaDaRequisicao(EnvioDeEmail envioDeEmail, Executor executor) {
        this.envioDeEmail = envioDeEmail;
        this.executor = executor;
    }

    public void enviar(String destino, MensagemDeEmail mensagem, String assunto, Long usuarioId) {
        Map<String, String> contextoDoLog = ContextoDeLog.copiar();
        executor.execute(() -> ContextoDeLog.comContexto(contextoDoLog,
                () -> enviarAgora(destino, mensagem, assunto, usuarioId)));
    }

    private void enviarAgora(String destino, MensagemDeEmail mensagem, String assunto, Long usuarioId) {
        try {
            envioDeEmail.enviar(destino, mensagem);
            log.info("Email da conta enviado: assunto={} usuarioId={}", assunto, usuarioId);
        } catch (FalhaNoEnvioDeEmailException e) {
            log.warn("Email da conta falhou: assunto={} usuarioId={} causa={}", assunto, usuarioId,
                    e.getCause() == null ? e.getClass().getSimpleName() : e.getCause().getClass().getSimpleName());
        }
    }
}
