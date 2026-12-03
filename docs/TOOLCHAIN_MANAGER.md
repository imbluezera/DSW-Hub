# Toolchain Manager

## Funcional agora

- Detecta arduino-cli em entradas absolutas do PATH e no local habitual do Windows; também permite selecionar explicitamente seu executável por diálogo nativo.
- Consulta versão real, calcula SHA-256 e impede executar uma ferramenta modificada desde a detecção. Esse hash identifica o arquivo local; não prova por si só a autenticidade da origem.
- Caminho escolhido é persistido em `<userData>/workshop/arduino/tool.json`. A seleção de executável exige confirmação nativa antes de consultar a versão.
- Configuração JSON compatível com YAML é gerada em arduino-cli.yaml, com diretórios data/downloads/sketchbook separados da instalação pessoal do Arduino. Variáveis ARDUINO_* herdadas são removidas ao executar comandos para evitar redirecionamentos da configuração.
- Atualização explícita dos índices oficiais, consulta de cores instalados/disponíveis, placas e FQBN, instalação de core com versão explícita e confirmação nativa.
- Bibliotecas: consulta instalada/pesquisa no índice, seleção de versão e instalação após confirmação. Dependências ficam no sketchbook isolado; remoção e atualização automática não estão disponíveis.
- Instalações de core usam `--skip-post-install --skip-pre-uninstall --no-overwrite`. Nenhum instalador de driver é chamado pelo Hub.

O CLI pode baixar ferramentas auxiliares builtin ao inicializar índices ou instalar cores. Isso é mostrado no console e ocorre após a ação explícita do usuário; não é uma instalação automática de todas as toolchains. A primeira execução de consultas sem índices pode falhar e pedir atualização. O Hub não adiciona URLs de pacotes arbitrárias nesta fase.

## Contratos futuros

ToolchainProvider define detecção/diagnóstico. ManagedToolchainInstaller prepara install(version, expectedSha256) e removeManaged(version). Não há implementação de instalação/remoção gerenciada do próprio CLI, seleção paralela de versões, catálogo de binários ou atualização automática. Instalações externas nunca devem ser removidas pelo Hub. Uma implementação futura deve fixar versão, fonte oficial, SHA-256 e manifesto de posse, e confirmar download/remoção.

## Fontes e licenças

| Ferramenta | Fonte | Estado | Licença |
|---|---|---|---|
| Arduino CLI | [arduino/arduino-cli](https://github.com/arduino/arduino-cli) | Executada externamente | GPL-3.0 |
| PlatformIO Core | [platformio/platformio-core](https://github.com/platformio/platformio-core) | Contrato futuro | Apache-2.0 |
| esptool | [espressif/esptool](https://github.com/espressif/esptool) | Futuro flash adapter | GPL-2.0-or-later |
| CMake, Make, ARM GNU | Projetos oficiais de cada ferramenta | Não integrados | Rever versões/componentes antes de redistribuir |

O CLI, cores e compiladores não são incluídos no executável MIT do Hub. A validação autorizada usou o ZIP oficial Arduino CLI 1.6.0 Windows x64, conferido contra 1.6.0-checksums.txt da mesma release, e Arduino AVR Boards 1.8.6, com downloads e checksums administrados pelo CLI. A comparação com checksum publicado detecta corrupção; não substitui verificação criptográfica independente da identidade do fornecedor.

Redistribuir GPL exige preservar licença/avisos e cumprir os termos de fornecimento do código-fonte correspondente; Apache-2.0 exige avisos aplicáveis e NOTICE quando fornecido. Avalie os componentes exatos de cada release, em vez de atribuir a licença MIT do Hub a executáveis externos. Firmware gerado pode incorporar core e bibliotecas com licenças próprias: o núcleo Arduino AVR inclui LGPL-2.1-or-later, e as obrigações devem ser verificadas antes de distribuir firmware e objetos resultantes. Não há reclassificação automática de licenças pelo Workshop.

Referências primárias: [licença Arduino CLI](https://github.com/arduino/arduino-cli/blob/master/LICENSE.txt), [licença PlatformIO](https://github.com/platformio/platformio-core/blob/develop/LICENSE), [licença esptool](https://github.com/espressif/esptool/blob/master/LICENSE), [Arduino AVR headers](https://github.com/arduino/ArduinoCore-avr/blob/master/cores/arduino/Arduino.h).
