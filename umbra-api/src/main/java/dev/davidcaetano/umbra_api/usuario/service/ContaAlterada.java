package dev.davidcaetano.umbra_api.usuario.service;

public record ContaAlterada(Long usuarioId, String emailAvisado, AlteracaoDaConta alteracao) {

    @Override
    public String toString() {
        return "ContaAlterada[usuarioId=%d, alteracao=%s]".formatted(usuarioId, alteracao);
    }
}
