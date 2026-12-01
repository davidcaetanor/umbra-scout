# Umbra

Rastreador de preços de jogos digitais e hardware para o varejo brasileiro.

## Visão do produto

O Umbra acompanha preços de jogos e de componentes de hardware em várias lojas, guarda o histórico de cada observação e avisa o usuário por email quando um produto que ele acompanha atinge o preço que ele definiu.

O acompanhamento é feito sobre o produto, não sobre a loja. O usuário informa quanto quer pagar por um jogo ou por uma peça, e o sistema observa todas as lojas rastreadas e responde onde está o menor preço. Quando mais de uma loja atinge o alvo, o aviso lista todas, e a decisão de onde comprar fica com o usuário.

- Coleta agendada de preços, a cada 6 horas para jogos e a cada 12 horas para hardware.
- Histórico preservado sem sobrescrita, com gráfico em degraus, menor preço já registrado e comparação entre lojas.
- Uma linha por jogo ou peça na busca, independentemente de quantas lojas o vendem, e busca de jogos fora do catálogo.
- Aviso por email quando o preço cruza o alvo, em lote e em três horários por dia, com no máximo um aviso por monitoramento a cada 24 horas.
- Conta com email e senha, Discord ou Google, com confirmação de email e recuperação de senha.

Os preços vêm de três fontes, todas por API: IsThereAnyDeal, para jogos em reais em lojas como Steam, Nuuvem, GOG, Epic Games Store e GreenManGaming; a API da Steam; e o catálogo próprio da Kabum, para hardware.

## Repositório

| Pasta | Conteúdo |
| :---- | :------- |
| `umbra-api` | Coleta, persistência, autenticação, avisos e API REST |
| `umbra-web` | Interface de busca, acompanhamento, histórico e conta |
| `deploy` | Compose de produção, publicação por commit e backup |
| `contrato-api` | Referência publicada do contrato da API |

## Stack

| Serviço | Tecnologias |
| :------ | :---------- |
| `umbra-api` | Java 25, Spring Boot 4.1.1, Spring Security com JWT e OAuth2, Spring Data JPA, Flyway, PostgreSQL 18, Resilience4j, Testcontainers |
| `umbra-web` | Angular 22 com SSR, TypeScript, Tailwind CSS, Chart.js, Vitest, Playwright |

## Documentação

A documentação técnica, com requisitos, arquitetura da API e do web, contrato da API, modelo de dados, fontes, operação e qualidade, está no [Notion](https://app.notion.com/p/Umbra-3e2388cbec5b81378719dd2ffc121eef). A referência do contrato da API, gerada a partir do `openapi.json`, está publicada no [GitHub Pages](https://davidcaetanor.github.io/umbra-scout/).

## Contexto acadêmico

A primeira versão do Umbra é também o sistema do Projeto Integrador da disciplina de Qualidade de Software, no curso de Análise e Desenvolvimento de Sistemas da Universidade São Judas Tadeu.
No trabalho, o produto é especificado, avaliado segundo o modelo de qualidade da ISO/IEC 25010 e verificado por testes, com rastreabilidade entre requisitos e evidências.

Orientação: Prof. José Carmino Gomes Junior e Prof. Keity Yamamoto.
