package dev.davidcaetano.umbra_api.usuario.dto.validacao;

public final class NormalizacaoDeCep {

    private static final String MASCARA_DO_CEP = "[\s.-]";

    private NormalizacaoDeCep() {
    }

    public static String normalizar(String cep) {
        if (cep == null) {
            return null;
        }
        String semMascara = cep.replaceAll(MASCARA_DO_CEP, "");
        return semMascara.isEmpty() ? null : semMascara;
    }
}
