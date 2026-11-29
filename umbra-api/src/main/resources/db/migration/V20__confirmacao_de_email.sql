ALTER TABLE usuario
    ADD COLUMN email_confirmado_em      TIMESTAMPTZ,
    ADD COLUMN credenciais_alteradas_em TIMESTAMPTZ;

UPDATE usuario SET email_confirmado_em = criado_em WHERE google_id IS NOT NULL OR discord_id IS NOT NULL;

CREATE TABLE token_de_conta (
    id            BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id    BIGINT       NOT NULL,
    finalidade    VARCHAR(30)  NOT NULL,
    email         VARCHAR(320) NOT NULL,
    token_hash    CHAR(64)     NOT NULL,
    criado_em     TIMESTAMPTZ  NOT NULL,
    expira_em     TIMESTAMPTZ  NOT NULL,
    usado_em      TIMESTAMPTZ,
    invalidado_em TIMESTAMPTZ,
    CONSTRAINT fk_token_conta_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE,
    CONSTRAINT uq_token_conta_hash UNIQUE (token_hash),
    CONSTRAINT ck_token_conta_finalidade CHECK (finalidade IN ('CONFIRMACAO_DE_EMAIL')),
    CONSTRAINT ck_token_conta_hash CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT ck_token_conta_prazo CHECK (expira_em > criado_em)
);

CREATE INDEX ix_token_conta_usuario ON token_de_conta (usuario_id, finalidade, criado_em DESC);
CREATE INDEX ix_token_conta_aberto ON token_de_conta (usuario_id, finalidade)
    WHERE usado_em IS NULL AND invalidado_em IS NULL;
