package dev.davidcaetano.umbra_api.comum.limite;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.util.HexFormat;
import java.util.Objects;

public final class ChaveDeIp {

    private static final int BYTES_DO_PREFIXO_IPV6 = 8;

    private ChaveDeIp() {
    }

    // Uma conexão IPv6 costuma receber um /64 inteiro; contar por endereço deixaria o cliente trocar de IP a cada pedido.
    public static String de(String ip) {
        Objects.requireNonNull(ip, "ip é obrigatório");
        InetAddress endereco;
        try {
            endereco = InetAddress.ofLiteral(ip);
        } catch (IllegalArgumentException naoELiteral) {
            return ip;
        }
        if (!(endereco instanceof Inet6Address)) {
            return endereco.getHostAddress();
        }
        byte[] prefixo = new byte[BYTES_DO_PREFIXO_IPV6];
        System.arraycopy(endereco.getAddress(), 0, prefixo, 0, BYTES_DO_PREFIXO_IPV6);
        return HexFormat.of().formatHex(prefixo) + "::/64";
    }
}
