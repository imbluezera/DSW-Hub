# Project Registry e manifesto v1

Direção atual: Community Foundation 0.3.0, 4 de dezembro de 2026. O catálogo local está em `src/registry/projects.json`; `src/registry/index.ts` valida-o ao carregar com `parseProjectRegistry` de `src/shared/projects.ts`. Não há servidor ou sincronização remota. `ProjectRegistrySource` é apenas a fronteira prevista para uma fonte futura.

## Campos

Todos os objetos são estritos; campos desconhecidos, inclusive comandos/scripts/flags, são rejeitados. IDs têm até 80 caracteres ASCII minúsculos, números e hífens. Registry: até 500 projetos, com IDs únicos.

| Campo | Conteúdo |
|---|---|
| schemaVersion | Literal 1; evolução exige schema/migração explícita |
| id, name, description, category | Identificação e texto escapado; categoria wheels/pedals/shifters/button-boxes/dashboards/accessories |
| author, contributors, license, repository | Autoria e origem; HTTPS sem credenciais/fragmento. Valores ainda não confirmados são null apenas para planejados |
| images | Lista de assets locais wheel/pedals/box e legendas; não são paths de arquivos ou URLs executáveis |
| difficulty | beginner/intermediate/advanced/unconfirmed |
| hardware | IDs, nome, microcontrolador, compatibilidade declarada validated e regiões de memória start/size |
| components | Nome, quantidade, notas e URL opcional |
| pinout | Pino, sinal e notas |
| documentation | Seção, título, texto simples e URL HTTPS opcional |
| options | IDs, labels e choices permitidos |
| methods | IDs fixos de adaptador e instruções de conexão, recuperação e pós-instalação |
| firmware | Releases com IDs/versões/notas e variantes explicitamente publicadas |
| configurator | ID opcional de configurador registrado; null significa ausente |
| maturity, validationNotes | planned/experimental/validated e explicação. Schema não certifica bancada nem autoria |

Projetos não planejados exigem autor, licença e repositório preenchidos. As quatro entradas iniciais são planejadas: Arduino FFB Wheel, OpenFFBoard, Odrive-Wheel, DSW Wheel F401. Não foi presumido repositório, licença original, pinagem, BOM ou arquivo compilado para essas entradas.

## Releases e variantes

Uma release contém variantes com id/name, valores exatos de todas as opções, boardIds, métodos e um artefato. Não é gerado o produto cartesiano de escolhas: `resolveVariant` retorna somente uma variante cadastrada ou null. Referências a placas/métodos inexistentes, combinações/IDs duplicados e valores desconhecidos são rejeitados.

Artefato: format bin/hex/elf/uf2, size positivo até 64 MiB, sha256 hexadecimal completo, URL HTTPS opcional e, quando aplicável, region/address/memorySize. size é tamanho do arquivo; memorySize é o intervalo de imagem declarado, que pode diferir do tamanho de um ELF/HEX. Endereços/intervalos devem caber nas regiões de todas as placas da variante. Isso é validação de metadata, não um parser completo da imagem ou confirmação física do alvo.

As seções overview/schematics/assembly/printing/configuration/calibration/diagnostics aparecem apenas quando há documentação. Componentes/pinagem/firmware têm listas próprias. Não é permitido inserir HTML, scripts ou instruções de shell como mecanismo executável; os textos são renderizados pelo escape do React, sem interpretação de Markdown/HTML.

## Confiança futura

Um hash publicado junto a um arquivo verifica correspondência, não identidade do mantenedor. A sincronização GitHub precisará de política de fontes, assinatura/pinning, limite de bytes, revisão de licenças e cache antes de ser implementada. A propriedade maturity é declaração do catálogo, não autorização automática para gravar.

Os testes com releases artificiais estão exclusivamente em `tests/projects.test.ts`, identificados TEST ONLY; nenhum fixture de firmware é servido como projeto funcional.
