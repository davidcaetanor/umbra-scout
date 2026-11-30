# Deploy

Produção: `compose.yaml`, 

## `.env`, ao lado deste arquivo

| Variável                            | Obrigatória | Padrão      |
| :---------------------------------- | :---------- | :---------- |
| `UMBRA_DB_NAME`                     | sim         | nenhum      |
| `UMBRA_DB_USER`                     | sim         | nenhum      |
| `UMBRA_DB_PASSWORD`                 | sim         | nenhum      |
| `UMBRA_JWT_SECRET`                  | sim         | nenhum      |
| `UMBRA_COLETA_CONTATO`              | sim         | nenhum      |
| `ITAD_API_KEY`                      | sim         | nenhum      |
| `DISCORD_CLIENT_ID`                 | sim         | nenhum      |
| `DISCORD_CLIENT_SECRET`             | sim         | nenhum      |
| `GOOGLE_CLIENT_ID`                  | sim         | nenhum      |
| `GOOGLE_CLIENT_SECRET`              | sim         | nenhum      |
| `UMBRA_LOGIN_RETORNO_FRONT`         | sim         | nenhum      |
| `UMBRA_JWT_TTL_HORAS`               | não         | `6`         |
| `UMBRA_CORS_ORIGENS`                | não         | nenhuma     |
| `UMBRA_IMAGE_TAG`                   | não         | `latest`    |
| `UMBRA_COLETA_HABILITADA`           | não         | `false`     |
| `UMBRA_COLETA_AGENDA_RODADAINICIAL` | não         | `false`     |
| `UMBRA_NOTIFICACAO_AVALIACAO_HABILITADA` | não   | `true`      |
| `UMBRA_NOTIFICACAO_ENVIO_HABILITADO` | não     | `false`     |
| `UMBRA_EMAIL_HABILITADO`            | não         | `false`     |
| `UMBRA_SMTP_HOST`                   | com email   | nenhum      |
| `UMBRA_SMTP_PORT`                   | não         | `587`       |
| `UMBRA_SMTP_USER`                   | com email   | nenhum      |
| `UMBRA_SMTP_PASSWORD`               | com email   | nenhum      |
| `UMBRA_SMTP_REMETENTE`              | com email   | nenhum      |
| `UMBRA_FRONT_URL`                   | com email   | nenhum      |
| `UMBRA_WEB_API_URL`                 | sim (web)   | nenhum      |
| `UMBRA_WEB_LOGIN_GOOGLE`            | não         | `false`     |
| `UMBRA_WEB_IMAGE_TAG`               | não         | `latest`    |
| `UMBRA_BACKUP_DIAS`                 | não         | `10`        |
| `UMBRA_BACKUP_PASTA`                | não         | `./backups` |
| `UMBRA_BACKUP_REMOTO`               | não         | nenhum      |
| `UMBRA_BACKUP_AGE_DESTINATARIO`     | com remoto  | nenhum      |

Sem qualquer uma das obrigatórias a aplicação morre na partida. `UMBRA_JWT_SECRET` precisa de pelo menos 32 caracteres (256 bits). `UMBRA_COLETA_CONTATO` tem que ser um email válido: ele vai no `User-Agent` da coleta.

`UMBRA_CORS_ORIGENS` lista, separadas por vírgula, as origens do frontend autorizadas a chamar a API pelo navegador (`https://host` ou `https://host:porta`, sem curinga). Sem ela, nenhuma origem externa é aceita.

Login com Discord e Google: as credenciais vêm da aplicação registrada em cada provedor, que precisa aceitar como endereço de retorno `https://<host da API>/login/oauth2/code/discord` e `https://<host da API>/login/oauth2/code/google`. `UMBRA_LOGIN_RETORNO_FRONT` é a URL da tela do frontend que recebe `?codigo=` ou `?erro=` ao fim do login e troca o código pelo token em `POST /auth/oauth2/token`.

`UMBRA_NOTIFICACAO_AVALIACAO_HABILITADA=false` desliga a avaliação dos alvos depois de cada rodada; nenhum aviso é registrado enquanto estiver desligada.

`UMBRA_EMAIL_HABILITADO=true` liga o envio de email pelo SMTP. Com ele ligado, as variáveis marcadas "com email" passam a ser obrigatórias: o servidor SMTP exige STARTTLS, `UMBRA_SMTP_REMETENTE` é o endereço autenticado no provedor e `UMBRA_FRONT_URL` é a origem do front (`https://host`, sem caminho), usada nos links e no retrato do email. Desligado, nenhum email sai e o log registra só o assunto.

`UMBRA_NOTIFICACAO_ENVIO_HABILITADO=true` liga o email de alvo atingido, enviado às 08:00, 13:00 e 19:00 de Brasília, só para contas com email confirmado; exige `UMBRA_EMAIL_HABILITADO=true`, e a API não sobe com o primeiro ligado e o segundo desligado. Avisos pendentes há mais de 24 horas são descartados no despacho seguinte, então ligar o envio depois de dias desligado não manda acumulado.

`UMBRA_DB_URL`, `SPRING_PROFILES_ACTIVE=prod` e `TZ` já vêm no compose.

Frontend (`web`): `UMBRA_WEB_API_URL` é a origem da API como o navegador a vê (`https://host`, sem caminho), e `UMBRA_WEB_LOGIN_GOOGLE` mostra ou oculta o botão do Google. Na partida do contêiner, as duas são validadas e gravadas como bloco de dados em toda página servida, inclusive a inicial e o catálogo, que saem pré-renderizados do build, para o front iniciar sem pedir nada antes; uma página sem o marcador do bloco impede a subida; o `config.json` segue gerado com o mesmo conteúdo. `UMBRA_WEB_API_URL` com caminho, barra no fim ou caractere fora de letra, número, ponto, hífen e dois-pontos impede a subida. O serviço recebe só essas duas variáveis, nunca o `.env` inteiro: tudo o que chega ao front é público. A origem do front precisa estar em `UMBRA_CORS_ORIGENS`, e `UMBRA_LOGIN_RETORNO_FRONT` aponta para `https://<host do front>/login/callback`. O contêiner roda sem root e com sistema de arquivos somente leitura.

Imagens (`imagens`): o front serve as capas em `/imagens/itad/` e `/imagens/kabum/` e as entrega ao imgproxy, que busca a imagem na origem e devolve em WebP. A URL pública leva a largura (`/imagens/240/itad/...`), o front pede a capa em 240, 480 ou 600 px conforme a tela, e o Caddy recusa com 404 qualquer outra largura; o imgproxy aceita só os presets dessas três larguras, em WebP 82, e o preset `capa`, mantido por uma versão para a imagem anterior do front, e só as origens do ITAD e da Kabum, não publica porta e não lê o `.env`. O contêiner roda sem root e com sistema de arquivos somente leitura. Sem cache na frente, cada pedido de imagem que o navegador ainda não tem converte de novo; o navegador guarda a capa do ITAD por um ano, porque o endereço muda quando a capa muda, e a foto da Kabum por 30 dias, porque a loja pode trocar a foto no mesmo endereço. Quando a origem não tem a imagem, o imgproxy devolve a capa reserva com 200 e validade de 1 dia, para a imagem real aparecer quando a loja publicar; a reserva é o `capa-reserva.png` desta pasta, em base64 no `compose.yaml`, e o Playwright confere que os dois batem.

## HTTPS

A API escuta só em `127.0.0.1:8080` e não deve ser exposta em HTTP: login e token trafegam por ela. Na frente dela fica um proxy reverso com HTTPS no mesmo host, por exemplo o Caddy:

```
api.exemplo.com {
    reverse_proxy 127.0.0.1:8080
}

exemplo.com {
    reverse_proxy 127.0.0.1:8081
}
```

O perfil `prod` confia no `X-Forwarded-For` apenas quando a conexão vem do próprio host, então o IP do cliente usado nos limites por IP é o informado pelo proxy, e um cabeçalho enviado direto de fora é ignorado.

O projeto do compose se chama `umbra`, e o volume do banco tem nome fixo no `compose.yaml`.

Permissão: `chmod 700` no diretório e `chmod 600` no `.env`.

## Instalar

A pasta de deploy guarda só o `compose.yaml`, o `.env` e os dois scripts desta pasta. Para começar, baixe os scripts do commit que vai subir e escreva o `.env`:

```bash
install -d -m 700 <pasta> && cd <pasta>
for f in attumbra.sh backup.sh; do curl -fsSL "https://raw.githubusercontent.com/davidcaetanor/umbra-scout/<commit>/deploy/$f" -o "$f"; done
chmod 700 attumbra.sh backup.sh
```

## Subir e atualizar

```bash
<pasta>/attumbra.sh <commit>
```

O script baixa o `compose.yaml` e o `backup.sh` daquele commit, faz um backup, fixa `UMBRA_IMAGE_TAG` e `UMBRA_WEB_IMAGE_TAG` nos 7 primeiros caracteres do commit quando a imagem correspondente existe (o CI só publica a imagem da parte que mudou; sem imagem naquele commit, a atual é mantida), roda `pull` e `up -d` e espera `api` e `web` ficarem saudáveis por até 2 minutos.

## Rollback

```bash
<pasta>/attumbra.sh <commit anterior>
```

O commit precisa ter o `deploy/backup.sh`; para um anterior a ele, fixe `UMBRA_IMAGE_TAG` e `UMBRA_WEB_IMAGE_TAG` à mão no `.env` e rode `docker compose up -d`. As tags estão em `ghcr.io/davidcaetanor/umbra-api` e `umbra-web`.

## Backup

```bash
<pasta>/backup.sh
```

Gera `umbra-<data UTC>.dump` (`pg_dump -Fc`) em `UMBRA_BACKUP_PASTA`, confere o arquivo com `pg_restore --list` antes de aceitá-lo e apaga os dumps locais com mais de `UMBRA_BACKUP_DIAS` dias. Com `UMBRA_BACKUP_REMOTO` (um destino do `rclone`, no formato `remoto:caminho`), a cópia sai cifrada com `age` para a chave pública em `UMBRA_BACKUP_AGE_DESTINATARIO`; sem a chave, o script se recusa a enviar. O envio dispensa a consulta do objeto que o `rclone` faz depois do upload, que alguns armazenamentos S3 com retenção de objeto recusam, e confere o tamanho pela listagem do destino. A chave privada nunca fica no servidor. A retenção no destino remoto é uma regra de ciclo de vida do próprio armazenamento, com o mesmo número de dias.

Agendamento diário, fora dos horários da coleta, com a pasta e o horário da instalação:

```bash
( crontab -l 2>/dev/null; echo '<minuto> <hora> * * * <pasta>/backup.sh >> <pasta>/backups/backup.log 2>&1' ) | crontab -
```

Restaurar, depois de exportar a tabela `conta_excluida` do banco atual (se ele abrir) para reaplicar as exclusões posteriores ao backup:

```bash
age -d -i chave.txt umbra-<data>.dump.age > umbra.dump
docker compose exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < umbra.dump
```

Em seguida, apague de novo as contas exportadas: `delete from usuario where id in (<ids da conta_excluida>);`.

## Logs

```bash
docker compose logs -f api
```

Rotação declarada no compose: 20 MB por arquivo, 5 arquivos por serviço. Para guardar uma janela inteira, extraia antes de ela rolar:

```bash
docker compose logs --no-color --timestamps api > umbra-api.log
```

## Obs Postgres

- **O volume monta `/var/lib/postgresql`, não `/var/lib/postgresql/data`.** A imagem 18 põe o `PGDATA` em `18/docker`; montar o caminho antigo faz o banco nascer vazio a cada recriação. Confira com `docker compose exec postgres printenv PGDATA`.
