> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Validação do DSW Workshop — Phase 02

Este documento preserva a validação original. A evolução do Board Manager, o novo layout de dados de pacotes e a compilação real STM32 estão em [BOARD_MANAGER_VALIDATION.md](BOARD_MANAGER_VALIDATION.md); não confundir as contagens históricas abaixo com a suíte atual.

Data: 3 de dezembro de 2026. Windows x64, Node 26.3.1, npm 11.16.0, Electron 45.6.0. Aplicativo v0.2.0.

## Ferramentas utilizadas

- Arduino CLI **1.6.0**, ZIP Windows x64 obtido da [release oficial](https://github.com/arduino/arduino-cli/releases/tag/v1.6.0). SHA-256 conferido contra o arquivo 1.6.0-checksums.txt da mesma release, antes de extrair e executar.
- Arduino AVR Boards **1.8.6**, FQBN **arduino:avr:uno**. Instalação explicitamente autorizada pelo usuário para validar sem hardware, em `.workshop-validation/arduino`.
- A instalação existente Arduino CLI 1.5.1 do computador foi detectada e consultada; não foi substituída. A cópia de validação 1.6.0 é independente.
- O CLI baixou compilador AVR e ferramentas auxiliares exigidas pelo core. Scripts de instalação/pré-remoção foram ignorados. Nenhum driver foi instalado ou alterado.

## Resultados reais

| Verificação da versão final | Resultado |
|---|---|
| Lint | Passou, sem avisos |
| Type checking | Passou |
| Vitest com preparação explícita do CLI | 36 testes passaram (35 unitários/serviços + 1 integração real) |
| Build Electron/Vite | Main, preload e renderer passaram |
| Playwright/Electron | 4 cenários passaram, incluindo build/exportação real |
| npm audit | 0 vulnerabilidades |
| npm run test:arduino | Comando reproduzível executado: 1 integração real passou |
| Smoke empacotado | app.isPackaged=true, versão 0.2.0; workspace, Monaco, tema Panda e descoberta nativa passaram |
| npm run package | Passou com prebuilds Node-API: release/DSW Hub 0.2.0.exe, Windows x64 portátil |

O fixture `fixtures/Blink/Blink.ino` compilou com sucesso e retornou:

| Medida | Resultado |
|---|---|
| Exit code | 0 |
| Flash usada / disponível | 924 / 32.256 bytes |
| RAM usada / disponível | 9 / 2.048 bytes |
| Blink.ino.hex | 2.615 bytes |
| Blink.ino.elf | 14.420 bytes |
| Blink.ino.with_bootloader.bin | 32.768 bytes |
| Blink.ino.with_bootloader.hex | 3.972 bytes |
| Blink.ino.eep | 13 bytes |

Os tamanhos representam a ferramenta/core/configuração utilizados, não estimativas universais. Avisos reais de parâmetros não utilizados no core AVR foram registrados como warnings, sem invalidar o build.

Um segundo sketch com erro de sintaxe real retornou exit code 1 e diagnóstico em Broken.ino. Uma terceira compilação foi cancelada durante o processo real do CLI e retornou status cancelled, sem artefatos anunciados como válidos. Resultados e logs completos da execução local estão na pasta ignorada `.workshop-validation/builds/` e em `.workshop-validation/validation-results.json`.

O E2E de build usou Electron real, IPC validado e uma cópia isolada dos dados AVR preparados: abriu o projeto, verificou bloqueio de build sem confiança, consultou core/placas reais, confirmou confiança, compilou e exportou HEX e log reais para uma pasta temporária. Upload permaneceu desabilitado. Diálogos nativos são respondidos programaticamente pelos testes, sem enfraquecer a API de produção.

## Reproduzir no aplicativo

```powershell
npm ci
npm run dev
```

1. Em **Board Manager**, detecte ou selecione o Arduino CLI oficial. Consulte a versão e o caminho exibidos.
2. Use **Atualizar índices oficiais**. Revise a instalação de `arduino:avr@1.8.6` e confirme o download no diretório isolado do Hub.
3. Em **Workshop**, use **Abrir projeto** e selecione `fixtures/Blink`, ou crie outro sketch Blink com **Novo sketch**.
4. Consulte placas instaladas e selecione Arduino Uno. FQBN: `arduino:avr:uno`.
5. Inspecione o código, use **Revisar e confiar** e confirme o caminho no diálogo nativo.
6. Use **Build**. Confira saída real, status, memória e diagnósticos. **Cancelar operação** encerra uma execução em andamento.
7. Use **Exportar artefatos**, escolhendo a pasta de destino. Será criada `dsw-build-<UUID>` com artefatos, build.log e result.json.

Nenhuma placa precisa estar conectada. Não use Upload: não existe adaptador de gravação nesta fase.

## Reproduzir testes automatizados

Verificações gerais:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit
```

Sem configuração explícita, a integração real de compilação e o E2E de build são marcados como ignorados, em vez de fabricar resultados ou baixar ferramentas. Os demais testes de arquivos, processos, editor, temas e serial mock não exigem Arduino CLI/core.

Neste workspace já foi preparada, com autorização, uma instalação isolada. Para repetir a compilação real:

```powershell
npm run test:arduino
```

Para incluir também a integração e o build E2E na suíte completa:

```powershell
$env:DSW_TEST_CLI = (Resolve-Path '.workshop-validation/tools/arduino-cli-1.6.0/arduino-cli.exe').Path
$env:DSW_TEST_ARDUINO_DATA = (Resolve-Path '.workshop-validation/arduino').Path
npm test
npm run build
npm run test:e2e
```

Em outro computador, prepare o CLI e o core pela fonte oficial e forneça seus próprios caminhos. `DSW_TEST_ARDUINO_DATA` deve apontar ao diretório que contém `data/`, `downloads/` e `sketchbook/`, não diretamente a `data/`. O script de validação exige AVR 1.8.6 e não instala nada automaticamente. Não aponte ao diretório de um Hub em execução; use uma preparação isolada.

## Hardware e serial

Na enumeração real deste ambiente: **COM1**, **10 interfaces HID**, **0 USB DFU**, sem falhas reportadas pelos providers. Isso descreve somente o computador da validação e não é inserido como dado fixo no aplicativo. Nenhuma dessas portas foi aberta para testar a entrega e nenhum texto foi enviado a hardware físico.

O teste serial usa **@serialport/binding-mock** explicitamente: verifica recepção UTF-8 fragmentada, envio manual com CRLF, log, exclusividade e desconexão. Isso comprova o fluxo do serviço, não uma comunicação física. Loopback em uma placa conhecida, hotplug, DTR/RTS e diferentes drivers/baud rates ainda exigem bancada. Não foi instalado driver ou par COM virtual para simular esse resultado como hardware real.

## Revisão visual e limites

O smoke usou `release/win-unpacked/DSW Hub.exe`, com perfil temporário separado. Criou um sketch local, abriu o Monaco a partir do app.asar, verificou o fundo Panda e enumerou COM/HID/DFU usando os prebuilds empacotados, sem falhas de provider nem erros JavaScript capturados. Captura adicional: `artifacts/packaged-workshop.png`. Nenhuma porta física foi aberta.

O empacotamento foi ajustado para `npmRebuild: false` após a tentativa inicial de node-gyp falhar. Os prebuilds Node-API foram efetivamente validados no executável empacotado; compilação nativa a partir de código-fonte e outras arquiteturas permanecem fora da validação desta entrega. O ícone continua sendo o padrão Electron e não há assinatura digital.

Capturas em `artifacts/workshop-1280.png`, `workshop-1440.png`, `workshop-2560.png`, `workshop-real-build.png` e `serial-monitor.png`. Workshop verificado em 1280×720, 1440×900 e 2560×1440 sem overflow horizontal. Tema do editor verificado em Panda e Akai; os seis temas e Theme Studio continuam cobertos pela suíte anterior. Busca/substituição, criação de arquivos, salvamento real, confirmação de descarte e confiança foram exercitados no Electron. O JSON foi validado pelo worker real do Monaco.

Project Mode, instalação/remoção gerenciada do próprio CLI, LSP C/C++, programadores externos e todos os adaptadores de flash permanecem planejados. Não houve integração de firmware externo, gravação de placas ou comando de motor. O aplicativo não contém sandbox de compiladores: confie somente em projetos e cores cuja execução você autoriza.
