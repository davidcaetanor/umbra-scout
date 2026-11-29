package dev.davidcaetano.umbra_api.comum.limite;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import io.github.resilience4j.ratelimiter.RateLimiter;
import io.github.resilience4j.ratelimiter.RateLimiterConfig;

import java.time.Duration;
import java.util.Objects;

public final class LimitePorIp {

    // Limite de memória contra quem varia o IP de origem: acima dele o Caffeine descarta os menos usados.
    private static final int MAXIMO_DE_IPS_EM_MEMORIA = 10_000;

    private final String nome;
    private final RateLimiterConfig configuracao;
    private final Duration janela;
    private final Cache<String, RateLimiter> porIp;

    public LimitePorIp(String nome, int tentativas, Duration janela) {
        this.nome = Objects.requireNonNull(nome, "nome é obrigatório");
        this.janela = Objects.requireNonNull(janela, "janela é obrigatória");
        this.configuracao = RateLimiterConfig.custom()
                .limitForPeriod(tentativas)
                .limitRefreshPeriod(janela)
                .timeoutDuration(Duration.ZERO)
                .build();
        // Expira após uma janela sem acesso: a essa altura o balde do IP já estaria cheio, então descartar não perde contagem.
        this.porIp = Caffeine.newBuilder()
                .expireAfterAccess(janela)
                .maximumSize(MAXIMO_DE_IPS_EM_MEMORIA)
                .build();
    }

    public boolean consumir(String ip) {
        return porIp.get(Objects.requireNonNull(ip, "ip é obrigatório"), chave -> RateLimiter.of(nome, configuracao))
                .acquirePermission();
    }

    public String nome() {
        return nome;
    }

    public Duration janela() {
        return janela;
    }
}
