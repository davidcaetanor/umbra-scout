package dev.davidcaetano.umbra_api.coleta.properties;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.YamlPropertiesFactoryBean;
import org.springframework.core.io.ClassPathResource;

import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;

class AgendaDePadraoTest {

    private static final String PREFIXO = "umbra.coleta.agenda.";

    @Test
    void refreshDoItad_deveRodarTambemDepoisDoFimDasPromocoesDaSteam() {
        assertThat(agenda().getProperty(PREFIXO + "refresh")).isEqualTo("0 30 0,6,12,15,18 * * *");
    }

    @Test
    void descobertaDaSteam_deveRodarTambemLogoDepoisDoInicioDasPromocoesDela() {
        assertThat(agenda().getProperty(PREFIXO + "descoberta.steam-api")).isEqualTo("0 15 0,6,12,15,18 * * *");
    }

    @Test
    void descobertasDoItadEDaKabum_naoDevemGanharRodadaExtra() {
        Properties agenda = agenda();

        assertThat(agenda.getProperty(PREFIXO + "descoberta.itad-api")).isEqualTo("0 5 0,6,12,18 * * *");
        assertThat(agenda.getProperty(PREFIXO + "descoberta.kabum-api")).isEqualTo("0 45 3,15 * * *");
    }

    private static Properties agenda() {
        YamlPropertiesFactoryBean yaml = new YamlPropertiesFactoryBean();
        yaml.setResources(new ClassPathResource("application.yaml"));
        return yaml.getObject();
    }
}
