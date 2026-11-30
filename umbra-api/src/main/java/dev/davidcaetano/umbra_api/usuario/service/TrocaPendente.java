package dev.davidcaetano.umbra_api.usuario.service;

public record TrocaPendente(Long usuarioId, String novoEmail) {

    @Override
    public String toString() {
        return "TrocaPendente[usuarioId=%d]".formatted(usuarioId);
    }
}
