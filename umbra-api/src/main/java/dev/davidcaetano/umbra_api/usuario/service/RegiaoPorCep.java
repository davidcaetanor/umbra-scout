package dev.davidcaetano.umbra_api.usuario.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Slf4j
@Component
public class RegiaoPorCep {

    private final ConsultaDeCep consultaDeCep;

    public RegiaoPorCep(ConsultaDeCep consultaDeCep) {
        this.consultaDeCep = consultaDeCep;
    }

    // Chamada externa: fica fora de qualquer transação, para não segurar conexão do pool até o timeout.
    public EnderecoInformado resolver(String cep) {
        if (cep == null) {
            return EnderecoInformado.SEM_CEP;
        }
        return new EnderecoInformado(cep, consultar(cep));
    }

    private Optional<RegiaoDoCep> consultar(String cep) {
        try {
            return consultaDeCep.consultar(cep);
        } catch (ConsultaDeCepIndisponivelException ex) {
            log.warn("Consulta de CEP indisponível, segue sem cidade e UF: causa={}", ex.getMessage());
            return Optional.empty();
        }
    }
}
