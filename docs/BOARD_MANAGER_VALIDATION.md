> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Board Manager multi-família — validação real

Data: 3 de dezembro de 2026. DSW Hub 0.2.0, Windows x64. Este documento registra a evolução do Board Manager e complementa o histórico AVR em WORKSHOP_VALIDATION.md.

## Implementação

- Fontes adicionais: adicionar, editar, remover, sugestões STM32duino/ESP32 e URL personalizada. Lista de até 20 URLs HTTPS únicas, sem credenciais/fragmentos, validada no renderer e no IPC; salvar exige confirmação nativa.
- Configuração persistente em board_manager.additional_urls; detect/use/reinício não apagam a lista.
- Pacotes instalados e disponíveis, pesquisa, versões reais do índice, instalar/atualizar/trocar versão e remover mediante confirmação. Core hooks de pós-instalação/pré-remoção continuam ignorados; não há instalação de drivers.
- Atualização de core/lib indexes e fontes adicionais pelo CLI. Download/instalação exibem saída real no console de pacotes. Não são fabricados percentuais.
- Opções da placa obtidas por board details, com labels/valores/defaults do core instalado; alteração consulta novamente o CLI. O FQBN derivado é somente leitura; backend verifica chaves e valores antes de compilar.
- boards-changed atualiza automaticamente as placas após operações de core, inclusive falhas potencialmente parciais. Nenhum core instalado gera estado vazio com acesso ao Board Manager.
- JSON de consultas é processado internamente. Logs, buffers e exportações de pacotes são separados de compilação. Resposta de consulta truncada acima de 32 Mi caracteres gera erro explícito.
- Upload continua desabilitado; não foi adicionada API de gravação.

Arquivos: src/shared/workshop.ts, src/preload/index.ts, src/main/workshop/{toolchains,controller,ipc,process-runner,build-manager}.ts, src/renderer/pages/{BoardManager,Workshop}.tsx, src/renderer/workshop/{WorkshopProvider,WorkshopFeedback}.tsx.

## Instalação autorizada

O usuário autorizou baixar o core oficial e suas ferramentas para compilação sem hardware. Foi usado o Arduino CLI existente **1.5.1**, sem substituí-lo. O índice oficial retornou **STMicroelectronics:stm32@3.1.0**, instalado com scripts de instalação/pré-remoção ignorados.

Índice: https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json. O CLI administrou os arquivos e checksums do pacote e dependências. A seleção da versão veio do índice consultado, não de um preset de produção. ESP32 foi incluído como fonte sugerida e seu índice foi atualizado; não houve instalação/compilação ESP32.

A preparação é independente do perfil real do aplicativo. Os dados de teste foram mantidos em uma pasta curta de validação sob LOCALAPPDATA; toolchains, logs e artefatos não são versionados. Evidência resumida local em `.workshop-validation/stm32/result.json` e origem/checksum em `.workshop-validation/stm32/source.json`.

## Placa e opções reais

O CLI retornou a família **Generic STM32F4 series**, base `STMicroelectronics:stm32:GenF4`. Dentro de Board part number, retornou **BlackPill F401CC**, valor `BLACKPILL_F401CC`, apropriado ao alvo STM32F401CCU6 desta compilação.

FQBN efetivamente usado no teste Release, composto a partir dos metadados:

```text
STMicroelectronics:stm32:GenF4:pnum=BLACKPILL_F401CC,xserial=generic,usb=none,xusb=FS,opt=osstd,dbg=none,rtlib=nano,upload_method=swdMethod
```

Oito grupos vieram do core 3.1.0: Board part number, U(S)ART support, USB support (if available), USB speed (if available), Optimize, Debug symbols and core logs, C Runtime Library e Upload method. Um snapshot dos metadados reais, sem paths pessoais, está em `fixtures/metadata/stm32-board-details.json`.

Upload method é apenas uma opção do core; selecioná-la não executa programador. A presença da opção USB não comprova funcionamento USB em hardware.

## Compilação e artefatos

`tests/stm32.integration.test.ts` usou os serviços reais do aplicativo e `fixtures/Blink/Blink.ino`. Build Release concluiu **success, exit code 0**, sem diagnósticos de erro/aviso retornados para esse build.

| Medida | Valor real |
|---|---:|
| Flash reportada pelo Arduino CLI | 9.828 / 262.144 bytes (3,75%) |
| SRAM estática reportada pelo CLI | 876 / 65.536 bytes (1,34%) |
| Imagem BIN completa | 10.260 bytes (3,91% da Flash) |
| Blink.ino.elf | 41.740 bytes |
| Blink.ino.hex | 28.943 bytes |
| Blink.ino.map | 1.078.874 bytes |

A integração verificou tamanhos não nulos, assinatura ELF e arquitetura ARM (EM_ARM=40), prefixo Intel HEX, vetor inicial de stack na faixa SRAM e vetor de reset na faixa Flash do F401CC. Não houve upload.

Uma conferência independente com o `arm-none-eabi-size -A` da ferramenta instalada encontrou `.data=128`, `.bss=748`, `.isr_vector=404`, `.text=8992`, `.rodata=708`, `.ARM=8`, `.init_array=12`, `.fini_array=8` e `._user_heap_stack=1540` bytes. `.data + .bss = 876` confirma o valor estático de SRAM. A reserva de heap/stack soma mais 1.540 bytes; não é medição de consumo em execução. A imagem inclui vetores/outras seções que não entram no total Flash resumido pelo regex do core; por isso BIN e Flash reportada diferem. O Hub mostra o valor reportado pelo CLI, sem apresentá-lo como medição física.

## Caminhos longos no Windows

A primeira instalação dentro da pasta longa do repositório falhou no GCC com `bits/c++config.h: No such file or directory`, embora o arquivo estivesse instalado. O probe do compilador mostrou includes multilib expandidos ignorados como inexistentes; um primeiro encurtamento ainda excedia o limite. A mesma instalação passou em um diretório curto, sem editar o core.

No aplicativo, configuração continua em `<userData>/workshop/arduino`, e os pacotes passaram para `<userData>/workshop/d`. A migração anterior arduino/data → d usa rename somente se o destino não existe. Havendo dois diretórios com dados, falha com mensagem e preserva ambos. Testes cobrem preservação de pacote e recusa de mesclagem. Perfis excessivamente longos ainda podem exceder limites do GCC; o Hub não altera políticas do Windows nem instala drivers para contornar isso.

## Testes e reprodução

Unitários novos: `tests/toolchains.test.ts` cobre URLs inseguras/duplicadas/limites, IPC estrito, persistência e migração, releases/versões, metadados registrados, confirmação e invalidação de placas, captura JSON interna/truncamento e argumentos de instalação/remoção.

E2E novo: `tests/boards.e2e.ts` contém fluxo vazio/CRUD/consentimento/persistência de URLs com Electron real e um cenário STM32 opt-in. Diálogos nativos recebem respostas programáticas no teste; o CLI e IPC permanecem reais. O cenário STM32 usa cópia privada dos pacotes preparados, sem confirmar remoção da instalação original.

| Verificação final | Resultado executado |
|---|---|
| Lint | 61 arquivos, aprovado sem avisos/correções |
| Type checking | Aprovado |
| Build | Main, preload e renderer aprovados |
| Vitest com AVR e STM32 preparados, CLI 1.5.1 | **51 aprovados**, nenhum ignorado |
| Suíte Electron com STM32/CLI 1.5.1 | **5 aprovados, 1 ignorado** (AVR opt-in sem variável de dados nessa execução) |
| E2E AVR separado com CLI 1.6.0 | **1 aprovado**, build e exportação reais |
| Empacotamento | Não repetido nesta evolução |

São seis cenários E2E distintos cobertos em duas execuções, não uma única suíte de seis. Sem configuração opt-in, o Vitest tem 49 casos gerais e ignora as duas integrações; E2E ignora os builds que não tiverem preparação.

No E2E STM32, o usuário simulado selecionou BlackPill F401CC e a opção real **CDC (generic 'Serial' supersede U(S)ART)**, reinstalou a versão já presente, recebeu a atualização de placas, confiou no Blink e compilou por UI/IPC. Resultado: success, Flash reportada **22.072/262.144 bytes**, SRAM **4.660/65.536 bytes**. São valores de outra configuração, distintos do teste USB none acima. Upload ficou desabilitado. Não houve comunicação USB física.

Layout sem overflow horizontal verificado automaticamente em 1280/1440/2560 px; capturas Board Manager/STM32 em 1280 px foram inspecionadas visualmente. Os seis temas e o Theme Studio continuam cobertos pelos E2E existentes. Uma falha inicial de rotação de banner por visibilidade/foco foi tratada trazendo a página de teste à frente antes da espera; a lógica de banners não foi alterada. Capturas ficam em artifacts/ e podem conter caminhos locais, por isso não são publicadas.

Para os checks gerais:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Para repetir a integração STM32, prepare explicitamente o CLI/core em um diretório curto e isolado, depois forneça seus próprios caminhos:

```powershell
$env:DSW_TEST_CLI = 'CAMINHO_ABSOLUTO_DO_ARDUINO_CLI'
$env:DSW_TEST_STM32_DATA = 'PASTA_ISOLADA_COM_DATA_DOWNLOADS_SKETCHBOOK'
npx vitest run tests/stm32.integration.test.ts
npm run build
npx playwright test tests/boards.e2e.ts
```

Sem essas variáveis, os testes opt-in são ignorados e não instalam ferramentas. Não use o diretório de um Hub em execução como preparação de testes. A validação do app usa um perfil temporário separado, nunca o perfil pessoal.

## Limites

Sem teste físico, flashing, drivers, reset ou comunicação USB/HID/serial com a placa. Instalação/compilação ESP32, Debug STM32, todas as combinações USB, atualização entre versões distintas e remoção confirmada de core pela UI ainda não têm validação real completa nesta tarefa. Consentimento/argumentos de remoção e troca de versão possuem testes de serviço. As licenças de core/compilador/firmware continuam independentes da MIT do Hub.
