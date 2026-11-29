package dev.davidcaetano.umbra_api.usuario.dto.validacao;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class SenhaNovaValidator implements ConstraintValidator<SenhaNova, String> {

    static final String CURTA_DEMAIS = "deve ter pelo menos " + PoliticaDeSenha.MINIMO_DE_CARACTERES + " caracteres";
    static final String LONGA_DEMAIS = "deve ter no máximo " + PoliticaDeSenha.MAXIMO_DE_BYTES + " bytes";

    @Override
    public boolean isValid(String senha, ConstraintValidatorContext contexto) {
        if (senha == null) {
            return true;
        }
        if (PoliticaDeSenha.curtaDemais(senha)) {
            return recusar(contexto, CURTA_DEMAIS);
        }
        if (PoliticaDeSenha.longaDemais(senha)) {
            return recusar(contexto, LONGA_DEMAIS);
        }
        return true;
    }

    private static boolean recusar(ConstraintValidatorContext contexto, String mensagem) {
        contexto.disableDefaultConstraintViolation();
        contexto.buildConstraintViolationWithTemplate(mensagem).addConstraintViolation();
        return false;
    }
}
