CREATE TABLE conta_excluida (
    usuario_id  BIGINT      PRIMARY KEY,
    excluida_em TIMESTAMPTZ NOT NULL
);

CREATE INDEX ix_conta_excluida_em ON conta_excluida (excluida_em);
