package dev.davidcaetano.umbra_api.catalogo.service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

final class ChaveDoPublicador {

    private static final Pattern MARCAS_DE_ACENTO = Pattern.compile("\\p{M}+");
    private static final Pattern FORA_DE_LETRA_OU_DIGITO = Pattern.compile("[^a-z0-9]+");

    private static final Set<String> FORMAS_JURIDICAS = Set.of(
            "co", "ltd", "limited", "inc", "incorporated", "llc", "llp", "corp", "corporation", "company",
            "plc", "gmbh", "ag", "sa", "sas", "sarl", "srl", "spa", "bv", "nv", "ab", "as", "oy", "kk",
            "pty", "pte");
    private static final List<List<String>> REGIOES = List.of(
            List.of("of", "america"), List.of("america"), List.of("americas"), List.of("europe"),
            List.of("eu"), List.of("uk"), List.of("japan"), List.of("asia"), List.of("kabushiki", "kaisha"));

    private ChaveDoPublicador() {
    }

    static String de(String publicador) {
        if (publicador == null) {
            return null;
        }
        List<String> palavras = palavras(publicador);
        return palavras.isEmpty() ? null : String.join(" ", semSufixos(palavras));
    }

    private static List<String> palavras(String publicador) {
        String semAcento = MARCAS_DE_ACENTO.matcher(Normalizer.normalize(publicador, Normalizer.Form.NFD)).replaceAll("");
        String limpo = FORA_DE_LETRA_OU_DIGITO.matcher(semAcento.toLowerCase(Locale.ROOT).replace("&", " and "))
                .replaceAll(" ")
                .strip();
        if (limpo.isEmpty()) {
            return List.of();
        }
        return juntarLetrasSoltas(Arrays.asList(limpo.split(" ")));
    }

    private static List<String> juntarLetrasSoltas(List<String> palavras) {
        List<String> juntas = new ArrayList<>();
        StringBuilder sigla = new StringBuilder();
        for (String palavra : palavras) {
            if (palavra.length() == 1) {
                sigla.append(palavra);
                continue;
            }
            if (!sigla.isEmpty()) {
                juntas.add(sigla.toString());
                sigla.setLength(0);
            }
            juntas.add(palavra);
        }
        if (!sigla.isEmpty()) {
            juntas.add(sigla.toString());
        }
        return juntas;
    }

    private static List<String> semSufixos(List<String> palavras) {
        List<String> restantes = new ArrayList<>(palavras);
        boolean removeu;
        do {
            removeu = removerFormaJuridica(restantes) || removerRegiao(restantes);
        } while (removeu);
        return restantes;
    }

    private static boolean removerFormaJuridica(List<String> palavras) {
        if (palavras.size() > 1 && FORMAS_JURIDICAS.contains(palavras.getLast())) {
            palavras.removeLast();
            return true;
        }
        return false;
    }

    private static boolean removerRegiao(List<String> palavras) {
        for (List<String> regiao : REGIOES) {
            int inicio = palavras.size() - regiao.size();
            if (inicio > 0 && palavras.subList(inicio, palavras.size()).equals(regiao)) {
                palavras.subList(inicio, palavras.size()).clear();
                return true;
            }
        }
        return false;
    }
}
