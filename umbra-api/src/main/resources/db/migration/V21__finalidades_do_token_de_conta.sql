ALTER TABLE token_de_conta DROP CONSTRAINT ck_token_conta_finalidade;

ALTER TABLE token_de_conta
    ADD CONSTRAINT ck_token_conta_finalidade CHECK (finalidade IN (
        'CONFIRMACAO_DE_EMAIL', 'REDEFINICAO_DE_SENHA', 'TROCA_DE_EMAIL', 'EXCLUSAO_DE_CONTA'));
