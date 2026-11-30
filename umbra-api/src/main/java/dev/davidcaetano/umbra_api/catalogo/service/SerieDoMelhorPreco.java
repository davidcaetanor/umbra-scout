package dev.davidcaetano.umbra_api.catalogo.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.SortedSet;
import java.util.TreeSet;

public final class SerieDoMelhorPreco {

    private SerieDoMelhorPreco() {
    }
    public static <K> List<DegrauDePreco> calcular(Map<K, List<DegrauDePreco>> degrausPorOferta) {
        List<List<DegrauDePreco>> ofertas = List.copyOf(degrausPorOferta.values());
        int[] degrausJaVigentes = new int[ofertas.size()];
        List<DegrauDePreco> serie = new ArrayList<>();

        for (Instant instante : todosOsInstantes(ofertas)) {
            DegrauDePreco melhor = null;

            for (int i = 0; i < ofertas.size(); i++) {
                List<DegrauDePreco> degraus = ofertas.get(i);
                while (degrausJaVigentes[i] < degraus.size()
                        && !degraus.get(degrausJaVigentes[i]).instante().isAfter(instante)) {
                    degrausJaVigentes[i]++;
                }
                if (degrausJaVigentes[i] > 0) {
                    melhor = menorEntre(melhor, degraus.get(degrausJaVigentes[i] - 1));
                }
            }

            DegrauDePreco degrau = melhor == null
                    ? new DegrauDePreco(instante, null, null)
                    : new DegrauDePreco(instante, melhor.valorCentavos(), melhor.valorOriginalCentavos());
            if (serie.isEmpty() || !serie.getLast().mesmoPreco(degrau)) {
                serie.add(degrau);
            }
        }

        return serie;
    }

    private static SortedSet<Instant> todosOsInstantes(List<List<DegrauDePreco>> ofertas) {
        SortedSet<Instant> instantes = new TreeSet<>();
        ofertas.forEach(degraus -> degraus.forEach(degrau -> instantes.add(degrau.instante())));
        return instantes;
    }

    private static DegrauDePreco menorEntre(DegrauDePreco atual, DegrauDePreco candidato) {
        if (candidato.valorCentavos() == null) {
            return atual;
        }
        return atual == null || candidato.valorCentavos() < atual.valorCentavos() ? candidato : atual;
    }
}
