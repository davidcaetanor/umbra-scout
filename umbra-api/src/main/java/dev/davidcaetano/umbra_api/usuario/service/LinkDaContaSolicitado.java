package dev.davidcaetano.umbra_api.usuario.service;

public record LinkDaContaSolicitado(Long usuarioId, String destino, LinkDaConta link, String token) {

    @Override
    public String toString() {
        return "LinkDaContaSolicitado[usuarioId=%d, link=%s]".formatted(usuarioId, link);
    }
}
