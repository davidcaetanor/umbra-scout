package dev.davidcaetano.umbra_api.comum.email;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;

public final class RetratoDoUmbra {

    public static final ImagemEmbutida FELIZ = new ImagemEmbutida("retrato",
            new ClassPathResource("templates/email/umbra-feliz-128.png"), MediaType.IMAGE_PNG_VALUE);

    private RetratoDoUmbra() {
    }
}
