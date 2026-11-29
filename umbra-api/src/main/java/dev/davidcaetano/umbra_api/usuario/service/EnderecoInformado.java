package dev.davidcaetano.umbra_api.usuario.service;

import dev.davidcaetano.umbra_api.usuario.entity.UsuarioEntity;

import java.util.Optional;

public record EnderecoInformado(String cep, Optional<RegiaoDoCep> regiao) {

    static final EnderecoInformado SEM_CEP = new EnderecoInformado(null, Optional.empty());

    public void aplicarEm(UsuarioEntity usuario) {
        if (cep == null) {
            usuario.removerCep();
            return;
        }
        regiao.ifPresentOrElse(
                encontrada -> usuario.informarCepComRegiao(cep, encontrada.cidade(), encontrada.uf()),
                () -> usuario.informarCep(cep));
    }
}
