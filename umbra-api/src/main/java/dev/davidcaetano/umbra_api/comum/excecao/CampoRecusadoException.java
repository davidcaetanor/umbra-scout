package dev.davidcaetano.umbra_api.comum.excecao;

public abstract class CampoRecusadoException extends ParametroInvalidoException {

    private final String campo;
    private final String motivo;

    protected CampoRecusadoException(String campo, String motivo) {
        super("O campo '%s' %s.".formatted(campo, motivo));
        this.campo = campo;
        this.motivo = motivo;
    }

    public String campo() {
        return campo;
    }

    public String motivo() {
        return motivo;
    }
}
