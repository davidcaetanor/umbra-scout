package dev.davidcaetano.umbra_api.usuario.service;

import java.time.Duration;

public record RegraDeEnvios(Duration intervaloEntreEnvios, int enviosPorDia) {
}
