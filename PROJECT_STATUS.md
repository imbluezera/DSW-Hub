# DSW Hub — estado real do projeto

**Snapshot: 3 de dezembro de 2026. Versão declarada: 0.2.0.**

Atualização: Board Manager multi-família, índices adicionais persistentes, versões e remoção de cores, opções reais de placas e logs separados. Compilação STM32F401CCU6 validada com CLI 1.5.1/core 3.1.0. Esta evolução integra a atualização de publicação em `main`, conforme seção 13.

Documento para transferência de contexto técnico e de produto. Baseado na leitura do código, configurações, testes, documentação e evidências locais, com execução das verificações descritas na seção 10. Requisitos e interfaces futuras não são tratados como funcionalidades entregues. Caminhos são relativos à raiz do repositório; não representam arquivos incluídos integralmente no pacote de contexto.

## 1. Visão geral

| Item | Estado observado |
|---|---|
| Nome | DSW Hub; pacote `dsw-hub`; descrição DIY Steering Wheel Hub |
| Versão/licença | `0.2.0`, MIT — `package.json`, `LICENSE` |
| Objetivo | Aplicativo desktop para reunir projetos DIY de sim racing, personalização visual, desenvolvimento embarcado e, futuramente, configuração/distribuição de firmware e integração com dispositivos |
| Produto funcional atual | Fundação visual personalizável + Workshop de arquivos/Arduino + Board Manager + descoberta nativa + Serial Monitor manual |
| Maturidade | Fundação funcional de desenvolvimento, com validação automatizada e compilações AVR e STM32 reais; ainda sem gravação de firmware ou configuração funcional de volantes/pedais |
| Plataforma validada | Windows x64. Não há evidência equivalente para macOS/Linux/outras arquiteturas |
| Backend remoto | Não existe servidor próprio, conta, autenticação, telemetria ou sincronização remota implementados |

Stack: Electron, React, TypeScript estrito, electron-vite/Vite, Tailwind CSS, componentes Button/Input/Dialog com Radix, Lucide, Zod, Monaco Editor, SerialPort, node-hid e USB nativo. Biome faz lint/formatação; Vitest e Playwright cobrem serviços e aplicação Electron. Versões e licenças estão na seção 7.

O aplicativo executa um CLI externo para Arduino. CLI, cores e compiladores não são embutidos no produto. A instalação local autorizada para validação não equivale a um instalador de toolchains implementado no Hub.

## 2. Estrutura do projeto

```text
.
├── package.json / package-lock.json      scripts, versões, distribuição
├── electron.vite.config.ts / vite.config.ts
├── tsconfig.json / biome.json
├── vitest.config.ts / playwright.config.ts
├── src/
│   ├── main/
│   │   ├── index.ts                     janela, segurança e ciclo de vida
│   │   └── workshop/
│   │       ├── ipc.ts                   validação e despacho IPC
│   │       ├── controller.ts            casos de uso e confirmações nativas
│   │       ├── workspace.ts             arquivos e confiança de projeto
│   │       ├── process-runner.ts        processos, logs e cancelamento
│   │       ├── toolchains.ts            Arduino CLI e índices/pacotes
│   │       ├── build-manager.ts         build Arduino e contratos futuros
│   │       ├── hardware.ts              descoberta COM/HID/DFU
│   │       ├── serial.ts                sessão serial e reserva de porta
│   │       └── flash.ts                 somente contratos de gravação
│   ├── preload/index.ts                 ponte nomeada window.workshop
│   ├── shared/workshop.ts               contratos e schemas IPC
│   └── renderer/
│       ├── index.tsx / index.html / env.d.ts / styles.css
│       ├── layouts/AppLayout.tsx        shell, sidebar, topbar
│       ├── pages/                       Home, módulos, Settings, ThemeStudio,
│       │                               Workshop, BoardManager, SerialMonitor
│       ├── components/                  Artwork, ProjectCard, ui/{button,input,dialog}
│       ├── lib/utils.ts                 composição de classes
│       ├── themes/                      schema, oficiais, contraste, provider
│       ├── storage/preferences.ts       preferências visuais locais
│       ├── banners/                     catálogo editorial e Hero
│       ├── data/projects.ts             três projetos demonstrativos
│       └── workshop/                    provider, CodeEditor, FileExplorer,
│                                       WorkshopFeedback e CSS
├── tests/                               unitários, integração opt-in e E2E
├── fixtures/Blink/Blink.ino              sketch real de validação
├── fixtures/metadata/                    opções reais STM32 3.1.0 para testes
├── scripts/                             validação Arduino e avisos de licença
├── docs/                                arquitetura/segurança/validação/roadmap
├── licenses/                            inventário e textos de licenças
├── README.md / AGENTS.md / ARCHITECTURE.md
├── DESIGN_SYSTEM.md / THEME_FORMAT.md / THIRD_PARTY_NOTICES.md
└── PROJECT_STATUS.md                    este snapshot
```

Pastas locais geradas ou auxiliares: `out/` (build), `release/` (portáveis e unpacked), `node_modules/`, `artifacts/`, `test-results/`, `.workshop-validation/` (CLI/core e evidências), `.research/` (referências externas). Existem scripts Python pontuais na raiz usados na construção anterior; não integram os scripts ativos do aplicativo. Nenhum desses conteúdos entra no pacote de compartilhamento.

**Separação de processos:** `src/main/index.ts` cria uma janela e instancia o controlador. O main possui arquivos, processos e hardware. O preload CJS (`out/preload/index.cjs`) expõe métodos específicos por `contextBridge`. React apenas solicita essas operações e mantém estado visual/editorial. `src/shared/workshop.ts` compartilha tipos serializáveis, não acesso a Node.

O renderer é organizado como `ThemeProvider` → `WorkshopProvider` → `HashRouter` → `AppLayout`; navegação interna funciona em `file://`. Configuração e divisão dos bundles: `electron.vite.config.ts`; os módulos nativos permanecem externos ao bundle do main.

## 3. Funcionalidades implementadas e classificação

**Critério:** “Implementada e testada” significa existir execução verificável no escopo indicado, não certificação completa. “Implementada, mas não testada” significa ausência de cobertura específica identificada, mesmo com lint/tipos aprovados. “Parcialmente implementada” identifica um fluxo com etapas concretas faltantes. “Demonstrativa ou mock” identifica conteúdo fictício ou simulação explicitamente delimitada. “Planejada” possui contrato/roadmap; “Não implementada” não possui execução funcional.

| Funcionalidade | Classificação | Evidência e alcance |
|---|---|---|
| Janela Electron, shell, sidebar, rotas, fallback | Implementada e testada | `src/main/index.ts`, `src/renderer/index.tsx`, `layouts/AppLayout.tsx`; E2E Electron |
| Preparação do binário Electron após instalação/início | Implementada e testada | Hooks `setup:electron` em `package.json`; correção histórica de “Electron uninstall” em `docs/VALIDATION.md`; hook E2E executado novamente |
| Seis temas oficiais e aplicação global | Implementada e testada | `themes/official.ts`, `provider.tsx`; unitários/E2E |
| Theme Studio: criar/duplicar/renomear/editar/salvar/aplicar/cancelar/excluir | Implementada e testada | `pages/ThemeStudio.tsx`; testes com arquivos e persistência reais |
| Importar/exportar `.dswtheme`, limites e validação | Implementada e testada | `themes/schema.ts`, `pages/ThemeStudio.tsx`; importação inválida/válida e download real |
| Avisos de contraste | Implementada e testada | `themes/contrast.ts`, `tests/themes.test.ts`; não constitui auditoria completa de acessibilidade |
| Preferências locais, recuperação de dados inválidos, sidebar e animações | Implementada e testada | `storage/preferences.ts`, `pages/Settings.tsx`; round-trip e reinício E2E |
| Banners fixo/aleatório por sessão/manual/rotação/minimalista | Implementada e testada | `banners/Hero.tsx`, `data.ts`; E2E de modos, rotação e movimento reduzido |
| Catálogo de projetos e detalhes | Demonstrativa ou mock | `data/projects.ts`, `pages/Modules.tsx`; três exemplos sem BOM, downloads ou backend |
| Comunidade e cartões editoriais | Demonstrativa ou mock | `pages/Modules.tsx`, `pages/Home.tsx`; conteúdo local |
| Configuração de dispositivos, Firmware Manager, ferramentas gerais | Não implementada | Rotas existem, conteúdo vazio/informativo em `pages/Modules.tsx` |
| Links/canais oficiais GitHub e Discord na interface | Não implementada | Páginas locais sem links; repositório de código documentado no README |
| Abrir projeto, novo Blink, árvore, leitura, criação e salvamento | Implementada e testada | `workspace.ts`, provider/editor; filesystem real em testes |
| Abas, busca/substituição, atalhos e proteção de rascunhos | Implementada e testada | `CodeEditor.tsx`, `WorkshopProvider.tsx`; Monaco e diálogos em E2E |
| JSON validado por worker local; destaque lexical | Implementada e testada | `CodeEditor.tsx`; E2E verifica erro JSON real |
| Workspace Trust e bloqueio de build não confiável | Implementada e testada | `workspace.ts`, `controller.ts`; testes de serviço e E2E |
| Detecção/versão do Arduino CLI, cores AVR/STM32 e placas/FQBN | Implementada e testada | `toolchains.ts`; integrações reais CLI 1.5.1, core AVR 1.8.6 e STM32 3.1.0; E2E AVR com CLI 1.6.0 |
| URLs adicionais: adicionar/editar/remover, sugestões e confirmação | Implementada e testada | `BoardManager.tsx`, schemas/IPC/controller; persistência, validação e consentimento em serviços e E2E |
| Pesquisa, filtros instalado/disponível e seleção de versões | Implementada e testada | `core list` + `core search --all`, testes de parser e consulta real STM32/AVR |
| Opções de placa e FQBN por metadados reais | Implementada e testada | `boardDetails`, `configuredFqbn`; BlackPill F401CC, USB e método do core exercitados em E2E |
| Escolha manual do executável, guarda de hash alterado | Implementada, mas não testada | Código em `controller.ts`/`toolchains.ts`; sem teste específico identificado para esses caminhos |
| Atualização dos índices pelo botão do Hub | Implementada, mas não testada | Comandos reais em `toolchains.ts`; não há teste específico completo dessa ação UI |
| Instalar/reinstalar core e atualizar placas automaticamente | Implementada e testada | Instalação real STM32 autorizada; reinstalação e evento boards-changed em E2E STM32/AVR |
| Atualizar/trocar versão e remover core | Implementada e testada | Argumentos/consentimento/invalidação cobertos por testes de serviço; cancelamento de remoção em E2E. Não houve troca entre versões distintas ou remoção confirmada reais nesta tarefa |
| Pesquisar/instalar bibliotecas com versão/consentimento | Implementada, mas não testada | `toolchains.ts`, `controller.ts`, `pages/BoardManager.tsx`; sem teste específico de instalação |
| Build Arduino Release, erro/cancelamento, logs/memória/artefatos/exportação | Implementada e testada | `build-manager.ts`; AVR real repetido e STM32 real com/sem USB CDC; artefatos/memória verificados |
| Build Arduino Debug | Implementada, mas não testada | Flag `--optimize-for-debug`; sem build Debug comprovado |
| Project Mode | Parcialmente implementada | Detecta PlatformIO/CMake/Make e permite editar; não compila esses sistemas |
| Flash Mode | Parcialmente implementada | Seleção BIN/HEX/ELF/UF2 e hash implementados, sem validação de compatibilidade ou gravação; inspeção sem teste específico |
| Upload e adaptadores AVRDUDE/DFU-util/ST-Link/OpenOCD/esptool | Planejada | `flash.ts`: contratos, lista vazia; botão desabilitado e nenhum IPC de upload |
| Descoberta COM/HID/USB DFU | Implementada e testada | `hardware.ts`; enumeração nativa nesta rodada. DFU retornou zero: detecção positiva ainda não comprovada |
| Serial RX/TX manual, exclusividade, log e desconexão | Implementada e testada | `serial.ts`; testes com binding mock, sem transmissão física |
| Pausa/timestamp/exportação do log serial na UI | Implementada, mas não testada | `pages/SerialMonitor.tsx`, `controller.ts`; sem cobertura específica ponta a ponta |
| Comunicação HID/transferências USB/protocolo de dispositivos | Não implementada | Só enumeração de descritores; não existem adaptadores de configuração/telemetria |
| Instalador gerenciado de CLI, múltiplas toolchains | Planejada | Interfaces em `toolchains.ts`, roadmap; não há downloader de produção |
| PlatformIO/CMake/Make/ARM GNU, LSP C/C++ | Planejada | Contratos/docs, sem execução correspondente |
| Firmware externo, motores/FFB/calibração | Não implementada | Ausência de integração funcional; estudo futuro em `docs/EMBEDDED_DEVELOPMENT_ROADMAP.md` |
| Catálogo remoto de temas/projetos/firmwares, conta/sync | Planejada | Extensibilidade e objetivos documentados; sem serviço remoto |

O mock serial pertence aos testes. O aplicativo de produção usa SerialPort real; não exibe dados de demonstração como descoberta real.

## 4. Interface e Design System

### Layout e páginas

Janela inicial 1440×960, mínima 1000×680, moldura nativa, sidebar recolhível e topbar. Navegação agrupada em Workspace, Development, Discover, Community e System. Home tem composição editorial de garagem, título atual **“SUA GARAGEM. SUAS REGRAS.”**, Hero e cartões. Footer usa a versão de `package.json` e indica Phase 02. Referências: `AppLayout.tsx`, `Home.tsx`, `styles.css`.

| Rota hash | Página/conteúdo real |
|---|---|
| `/` | Home editorial e projetos demonstrativos |
| `/workshop` | Editor, modos Arduino/Project/Flash, build, console e descoberta |
| `/boards` | Board Manager/Arduino CLI/cores/bibliotecas |
| `/serial` | Serial Monitor manual |
| `/devices` | Placeholder de configuração de dispositivos |
| `/firmwares` | Placeholder de catálogo/distribuição de firmware |
| `/tools` | Placeholder de ferramentas gerais |
| `/projects`, `/projects/:id` | Catálogo e detalhe demonstrativos, fallback para id inexistente |
| `/community` | Conteúdo editorial local |
| `/discord`, `/github` | Páginas informativas locais; link do repositório publicado consta no README, ainda não integrado à rota |
| `/themes` | Theme Studio |
| `/settings` | Preferências e informações do app |
| `*` | Página de endereço desconhecido |

Rotas: `src/renderer/index.tsx`; páginas futuras/demonstrativas: `pages/Modules.tsx`. Topbar não é um contador de hardware em tempo real. Não há autenticação ou perfil de usuário.

Componentes reutilizáveis: `components/ui/button.tsx` (variantes/tamanhos, Slot), `input.tsx`, `dialog.tsx` (Radix, overlay/portal/título/descrição), `ProjectCard.tsx`, SVGs locais em `Artwork.tsx`, `FileExplorer.tsx`, `WorkshopFeedback.tsx`, `CodeEditor.tsx`. `lib/utils.ts` combina `clsx` e `tailwind-merge`. Essas três primitivas formam a base local de componentes de interface; atribuições ficam nos avisos de licença.

Fontes locais: Inter (interface), Barlow Condensed (editorial), IBM Plex Mono (técnico), Noto Sans JP (detalhes japoneses). Ícones Lucide; editor inclui ícones próprios do Monaco. Ilustrações são SVGs locais originais, sem CDN ou fotografias externas. CSS global e CSS Workshop separados; regras responsivas e movimento reduzido existem. Testes verificam larguras desktop, não cobertura completa de mobile/leitores de tela.

### Temas e Theme Studio

`themes/official.ts` fornece Akai (padrão), Midnight, Touge, Amber, Panda (claro) e Aozora. `themes/schema.ts` define 16 tokens semânticos e metadata; provider converte tokens em variáveis CSS e `styles.css` mapeia-os para utilitários Tailwind. Monaco deriva suas cores do mesmo tema. A moldura nativa e o fundo inicial do BrowserWindow não são integralmente governados por esses tokens.

Temas oficiais são tratados como somente leitura pela UI; edição cria cópia personalizada com id independente. Studio mantém rascunho e prévia, salva/aplica, cancela, renomeia e exclui com confirmação. Excluir tema ativo volta a Akai. Trocar de rascunho pode exigir confirmação; sair da rota com rascunho visual não tem proteção equivalente à dos arquivos do Workshop.

Formato `.dswtheme`: JSON UTF-8, schema versão 1, campos estritos, metadata limitada, cores apenas `#RRGGBB`, todos os tokens obrigatórios, limite de importação 32 KiB. Importação gera novo id; coleção personalizada limitada a 100. Não aceita CSS, scripts ou URLs arbitrárias. Exportação usa Blob/download Chromium. Contraste verifica dez pares, em geral 4,5:1 para texto e 3:1 para foco; avisos são informativos. Referências: `THEME_FORMAT.md`, `themes/schema.ts`, `contrast.ts`, `pages/ThemeStudio.tsx`.

### Banners e persistência

Quatro itens editoriais locais em `banners/data.ts`, usando a mesma arte-base de garagem. Modos fixo, aleatório por sessão, rotação e minimalista; controles manuais; intervalo 5–120 s. Rotação pausa em hover/foco e não avança com documento oculto, animações desligadas ou movimento reduzido. Aleatório é estável na sessão do módulo renderer; navegação manual não persiste o índice.

`storage/preferences.ts` valida `localStorage["dsw-hub.preferences.v1"]`: tema ativo, temas personalizados, sidebar, animações e configuração de banner. Corrupção/indisponibilidade recupera padrões e avisa; tema inválido volta a Akai. Não há armazenamento remoto, banco de dados ou migração de perfil implementada. Preferências visuais persistem entre reinícios; arquivos/rascunhos/confiança/conexão do Workshop não.

## 5. Hardware e comunicação

Implementação em `src/main/workshop/hardware.ts`, `serial.ts`, `controller.ts`; contratos em `src/shared/workshop.ts`.

| Área | Comportamento real | Limite |
|---|---|---|
| COM/serial | `SerialPort.list()` retorna caminho e metadata disponíveis | Não identifica automaticamente placa/FQBN nem abre porta ao descobrir |
| HID | `node-hid.devicesAsync()` enumera interfaces/VID/PID/descritores | Não abre HID, não lê reports, não envia feature reports |
| USB | `usb.getDevices()` filtra interfaces classe `0xfe`, subclasse `0x01` | Lista candidatos DFU, não inventário USB geral nem transferência DFU |
| Providers | `DiscoveryProvider`, HidDiscoveryProvider e DfuDiscoveryProvider | Falhas viram warnings; sem provider de programador apesar da união de tipos prever `programmer` |
| Atualização | Descoberta sob ação/refresh da UI | Sem monitor contínuo/hotplug automático |
| Serial Monitor | Uma conexão, baud escolhido, RX UTF-8, envio explícito e terminadores none/LF/CR/CRLF | Sem protocolo binário de dispositivo, reconexão automática ou validação física comprovada |

Antes de conectar, o main exige confirmação nativa sobre identidade e possível reset DTR/RTS. Porta deve constar da enumeração atual. `PortRegistry` reserva por proprietário e normaliza caminhos Windows; driver usa `lock: true`. Erro/fechamento libera reserva. `SerialPort` abre com `autoOpen: false`; escrita usa write/drain e não envia comandos espontaneamente.

Log serial: até 2.000 registros/524.288 caracteres, cada registro limitado; direção RX/TX/system e timestamp. UI oferece pausa da exibição, timestamp, limpar e exportar buffer retido; pausar a tela não interrompe recepção. Não há gravação contínua automática em disco.

Sessões são instâncias locais do controlador: um projeto ativo, um executor de processos e uma conexão serial. Não existe gerenciador de várias sessões de dispositivos, adaptador de volante/pedais/button box, calibração de eixos, telemetria ou controle FFB. Futuros configuradores/flash precisam reutilizar a reserva de portas, não há integração desses consumidores ainda.

Nesta rodada ocorreu descoberta passiva real: **1 porta COM, 10 interfaces HID e 0 candidatos DFU, sem warnings**. Não houve abertura de porta física, envio de texto, mudança de driver ou gravação. Zero candidatos DFU não testa a identificação positiva de uma placa DFU.

## 6. DSW Workshop

### Editor e projetos

`workshop/CodeEditor.tsx` carrega Monaco sob demanda, pacotes/workers locais, sem CDN. C/C++/Arduino recebem gramática C++; JSON recebe validação real com schemas remotos desativados; Markdown/YAML/INI têm suporte lexical. Make/CMake usam destaque shell, sem semântica dessas linguagens. Não há clangd/LSP/IntelliSense C++; sugestões automáticas e autocomplete por palavras ficam desligados.

Abas e view state, explorer, localizar/substituir, Ctrl+S, Ctrl+Shift+S e Ctrl+N são reais. Dirty é comparação com texto salvo; fechar aba alterada pede confirmação, trocar projeto/fechar janela protege alterações via main. Diagnósticos geram markers; clique em problema abre arquivo, mas não posiciona na linha/coluna.

`workspace.ts` aceita uma pasta escolhida por diálogo, resolve realpath e lista arquivos textuais permitidos. Detecta, em ordem, PlatformIO, CMake, Make, Arduino ou desconhecido. Não migra projetos. Novo sketch cria pasta e Blink diretamente no filesystem, não usa `arduino-cli sketch new`.

Limites: 2 MiB por arquivo, 100 abas/paths dirty, listagem até 2.000 arquivos/12 níveis. Ignora diretórios de build/cache/dependências; rejeita symlinks/junctions. Leitura rejeita binário com NUL. Criar arquivo é exclusivo; salvar usa SHA-256 esperado, temporário no mesmo diretório, sync e rename. Teste de hard link confirma preservação de outro arquivo ligado ao conteúdo anterior. Não há renomear/excluir arquivo, watcher, diff de conflitos, histórico, recentes, autosave ou recuperação após crash.

### CLI, toolchains e Board Manager

`ArduinoToolchain` detecta configuração salva, entradas absolutas de PATH e local habitual no Windows. Aceita executável `arduino-cli(.exe)`, consulta `version --json`, calcula SHA-256 e reconfere antes de executar. Escolha manual pede confirmação e persiste o caminho. Não impõe uma versão mínima homologada além de reconhecer versão numérica.

O main gera configuração JSON compatível com YAML em `<userData>/workshop/arduino/arduino-cli.yaml`. Os pacotes/índices ficam em `<userData>/workshop/d/`; downloads/sketchbook permanecem em arduino/. A migração antiga arduino/data → d preserva dados sem mesclar diretórios. additional_urls aceita até 20 fontes HTTPS únicas, sem credenciais/fragmentos, persistidas após confirmação; há sugestões STM32duino/ESP32. Instalação insegura de bibliotecas continua desabilitada. Não reutiliza automaticamente o sketchbook pessoal. Detectar CLI executa sua versão mesmo sem projeto confiável; seleção manual e descoberta automática têm políticas de confirmação diferentes.

Operações reais: atualização de índices core/lib e fontes configuradas, `board listall`, `board details`, core list/search --all, instalação/troca fixada `id@versão`, core uninstall, library list/search/install fixada. `board listall` consulta definições instaladas, não dispositivos conectados. Core install/uninstall usam `--skip-post-install --skip-pre-uninstall`; a antiga flag --no-overwrite foi removida para permitir atualização/troca; confirmações padrão Cancelar informam download/destino. Bibliotecas/dependências ficam no sketchbook isolado. Há remoção confirmada e troca manual de versão de core; não há atualização automática, remoção de bibliotecas ou instalação de drivers. Download exibe stdout/stderr reais em console de pacotes, sem percentuais fabricados. JSON é processado internamente, com mensagens resumidas.

`ToolchainProvider` e `ManagedToolchainInstaller` são contratos, não um instalador de CLI funcional. `diagnose()` é diagnóstico básico da presença da ferramenta, sem API IPC própria nem auditoria completa do ambiente. Respostas externas JSON são interpretadas por helpers, não integralmente por schemas Zod de resposta.

### Compilação

`ArduinoBuildAdapter` é a única implementação concreta. Exige confiança de sessão, projeto Arduino, sketch `<pasta>.ino`, ausência de dirty e inspeção adicional contra links (até 10.000 diretórios/20 níveis). Verifica base do FQBN contra placas instaladas e cada chave/valor de opção por board details. O renderer mostra seletores gerados pelos metadados e FQBN somente leitura; não há presets inventados. Após instalação/remoção, boards-changed atualiza as placas ao fim da operação. Executa CLI `compile --fqbn ... --build-path ... --warnings all --verbose`, acrescentando `--optimize-for-debug` para Debug. Não oferece argumentos livres.

Builds usam `<userData>/workshop/builds/<UUID>`, separados do projeto. Resultado inclui status success/failed/cancelled, exit code, duração, FQBN, artefatos, diagnósticos e memória quando reconhecida. Só sucesso publica artefatos reais da raiz do build com extensões HEX/BIN/ELF/UF2/EEP/MAP. Grava `build.log` e `result.json`; exporta cópia em subpasta nova `dsw-build-<UUID>` escolhida pelo usuário. Exportação de log da toolchain usa buffer da sessão, podendo incluir várias operações, não apenas o último build.

Memória é extraída de dois padrões textuais em inglês emitidos por AVR e pelo STM32 testado; cores com outra saída podem não mostrar indicadores. Diagnósticos reconhecem `arquivo:linha:coluna: error/warning`, até 500; caminhos fora do projeto não concedem acesso a arquivos externos. stdout/stderr ao vivo são reais, mas o log consolidado do resultado concatena stdout e stderr e perde a ordem relativa entre streams.

`BuildManager` usa diretamente Arduino; interfaces PlatformIO/CMake/Make não possuem implementação/registro operacional. Nenhum build desses sistemas é disparado. Não existe terminal/shell livre.

### Flash, serial e processos externos

`flash.ts` define métodos AVRDUDE, DFU-util, ST-Link, OpenOCD e esptool, `FlashRequest`, `FlashAdapter` e uma lista vazia de adaptadores validados. **Upload sempre desabilitado; não existe método de upload no preload nem comando IPC.** Flash Mode apenas inspeciona nome/caminho/tamanho/SHA-256 de BIN/HEX/ELF/UF2 até 64 MiB, sem parser de formato, endereçamento ou compatibilidade.

Serial Monitor é a implementação descrita na seção 5, independente de build/FQBN. Selecionar placa não autoriza conexão ou gravação.

`ProcessRunner` usa spawn com arrays, `shell: false`, `windowsHide: true`, stdin ignorado; remove `ARDUINO_*` e `NODE_OPTIONS` herdados e fixa locale. Uma operação de toolchain/build por vez. Timeout padrão 15 minutos e versão 15 segundos; buffers comuns limitados por stream a aproximadamente 4 Mi caracteres; consultas JSON silenciosas capturam até 32 Mi e rejeitam truncamento. Logs de sessão e UI têm buffers separados por canal build/packages, respectivamente 2 Mi e 600 eventos/1 Mi por canal. Cancelamento usa PID próprio com `taskkill /T /F` no Windows; Unix usa grupo de processos/SIGTERM e fallback SIGKILL. Há execução real coberta por testes, mas não isolamento de compiladores: receitas/hooks confiados executam com permissões do usuário.

## 7. Dependências

Versões diretas fixadas em `package.json`; resolução transitiva em `package-lock.json`. Licenças conferidas nos inventários/metadados locais: `THIRD_PARTY_NOTICES.md`, `licenses/DEPENDENCIES.md`, `licenses/packages/` e `licenses/external-tools/`. Tabela resume principais pacotes, não substitui seus textos de licença.

| Biblioteca/ferramenta | Versão | Finalidade | Licença declarada/avisos |
|---|---|---|---|
| Electron | 45.6.0 | Runtime desktop, Chromium/Node | MIT + avisos dos componentes Chromium |
| React / react-dom | 19.3.1 / 19.3.1 | Interface | MIT |
| TypeScript | 7.0.2 | Tipos/transpilação | Apache-2.0 |
| Vite / electron-vite | 8.4.1 / 6.0.0 | Build/dev renderer e processos Electron | MIT |
| @vitejs/plugin-react | 6.3.1 | React no Vite | MIT |
| Tailwind CSS / @tailwindcss/vite | 4.3.5 / 4.3.5 | CSS e utilitários | MIT |
| react-router-dom | 7.18.7 | HashRouter | MIT |
| Zod | 4.6.7 | Validação de entradas, temas e preferências | MIT |
| @radix-ui/react-dialog / react-slot | 1.3.1 / 1.5.0 | Diálogos e composição | MIT |
| class-variance-authority | 0.7.1 | Variantes de componentes | Apache-2.0 nos metadados locais |
| clsx / tailwind-merge | 2.1.1 / 3.7.3 | Classes CSS | MIT |
| lucide-react | 1.87.0 | Ícones | ISC |
| monaco-editor / @monaco-editor/react | 0.58.0 / 4.7.0 | Editor e integração | MIT; avisos adicionais Monaco/Codicons CC-BY-4.0 |
| serialport | 13.0.0 | Enumeração e serial | MIT |
| node-hid | 3.4.0 | Enumeração HID | Metadados MIT OR X11; avisos BSD/hidapi preservados |
| usb | 3.3.1 | Descoberta USB DFU | MIT; binding nativo atual node-usb-rs/nusb |
| @fontsource/inter / barlow-condensed / ibm-plex-mono | 5.3.0 | Fontes locais | OFL-1.1 |
| @fontsource/noto-sans-jp | 5.3.1 | Fonte japonesa local | OFL-1.1 |
| @biomejs/biome | 2.6.10 | Lint/formatação | MIT OR Apache-2.0 |
| Vitest | 5.1.2 | Testes de serviços/unitários | MIT |
| @playwright/test | 1.65.2 | E2E Electron | Apache-2.0 |
| @serialport/binding-mock | 10.2.2 | Serial simulado em testes | MIT |
| electron-builder | 26.18.0 | Portável Windows | MIT |

Tipos de desenvolvimento: `@types/node` 26.6.11, `@types/react` 19.3.3, `@types/react-dom` 19.3.0, MIT. As primitivas adaptadas de terceiros mantêm avisos MIT. Ferramentas externas e firmware resultante têm licenças próprias: Arduino CLI GPL-3.0, core AVR com componentes LGPL e compilador/ferramentas com seus termos. Não atribuir automaticamente MIT a esses componentes. `docs/TOOLCHAIN_MANAGER.md` detalha o limite de redistribuição; CLI não acompanha o executável do Hub.

Dependências nativas de runtime: `@serialport/bindings-cpp`, node-hid e binding USB opcional específico do SO (Windows x64: `@node-usb/usb-win32-x64-msvc` 3.3.1). USB 3.3.1 não usa a antiga API libusb de versões anteriores do pacote. Empacotamento mantém `npmRebuild: false` e usa prebuilds Node-API; teste histórico no unpacked validou Windows x64, não compilação nativa do zero. Tentativa anterior de node-gyp falhou no ambiente com caminho contendo espaços/API tar. Ferramentas dev também podem usar binários por plataforma.

Overrides `tar ^8.0.2` e `minimatch ^11.0.8` mitigam alertas transitivos anteriores, com possível custo de compatibilidade futura. Avisos de dependências transitivas obsoletas e script pendente do electron-winstaller não significam, por si, falha atual ou vulnerabilidade reportada. Nesta tarefa `npm audit --json` retornou **zero vulnerabilidades**; isso não certifica dependências ou fornecedores.

## 8. Arquitetura

### Decisões técnicas observadas

- Single-window Electron com HashRouter; Node apenas no main e preload isolado.
- Main concentra casos de uso, diálogos, autoridade sobre caminhos/processos/hardware. Preload oferece API específica, não um transporte genérico controlável pelo renderer.
- Tipos e schemas em `src/shared/workshop.ts`; entradas estritas e operações limitadas. Retorno usa `Reply<T>` discriminado por `ok`, e eventos separados.
- Temas são dados JSON sem CSS livre; providers React mantêm preferências visuais e sessão do editor em contextos distintos.
- CLI é ferramenta externa identificada por caminho/versão/hash; dados isolados no userData. Confiança de projeto é explícita e temporária.
- Placa alvo/FQBN, dispositivo conectado e método de flash são conceitos separados. Não há upload implícito após compilar.
- Dependências nativas são externas ao bundle, fontes/Monaco locais. Build e dev são geridos por electron-vite; pacote portátil por electron-builder.

### Contratos e serviços

`Project` contém id, nome, root, mode, system, trusted, files e truncated; `SourceFile` contém path/text/hash. `ToolInfo` registra CLI/path/version/sha256/managed:false. `BuildResult` contém status/exitCode/duração/artefatos/memória/diagnósticos/FQBN. `BoardDetails`/`BoardOption` normalizam opções reais; `Core.versions` lista releases. `LogChannel` separa build/packages. `PortInfo`, `HardwareDevice`, `DiscoveryResult` e `SerialRecord` representam enumeração e log. `WorkshopState` agrega projeto, ferramenta, busy, serialPath/records e último build. `WorkshopAPI` define o contrato do preload. Todos em `src/shared/workshop.ts`.

Serviços concretos: `WorkspaceService`, `ProcessRunner`, `ArduinoToolchain`, `ArduinoBuildAdapter`, `BuildManager`, `HardwareDiscovery`, `PortRegistry`, `SerialMonitorService`, `WorkshopController`. `NativeDialogs` permite injetar respostas em testes; produção usa diálogos Electron. Contratos de extensão: `DiscoveryProvider`, `ToolchainProvider`, `ManagedToolchainInstaller`, `BuildAdapter` e `FlashAdapter`. A arquitetura prepara extensões, mas não existe descoberta dinâmica de plugins, marketplace, registro genérico funcional de builds ou executores de flash.

### API IPC disponível

Canal de requisição `dsw:workshop`, canal de evento `dsw:workshop-event`; validação em `src/main/workshop/ipc.ts`, schemas em `src/shared/workshop.ts`, ponte em `src/preload/index.ts`.

| Grupo | Comandos efetivamente aceitos |
|---|---|
| Estado/projeto | `state`, `openProject`, `newSketch`, `refreshFiles`, `readFile`, `saveFile`, `createFile`, `dirty`, `trust` |
| Ferramentas/pacotes | `detectTool`, `selectTool`, `updateIndexes`, `indexUrls`, `setIndexUrls`, `boards`, `boardDetails`, `cores`, `installCore`, `removeCore`, `libraries`, `installLibrary` |
| Build/inspeção | `build`, `cancel`, `exportArtifacts`, `exportBuildLog`, `exportPackageLog`, `selectFirmware` |
| Descoberta/serial | `discovery`, `serialConnect`, `serialDisconnect`, `serialSend`, `serialClear`, `exportSerialLog` |

São **33 comandos**, mais `onEvent(callback)` no preload para assinar/desassinar eventos log (canal build/packages), boards-changed, serial e serial-state. Não existe `upload`, `exec`, `invoke` genérico, seleção de caminho sem diálogo ou execução de comando livre. Comandos desconhecidos e propriedades extras são rejeitados.

### Armazenamento

| Local | Dados | Persistência |
|---|---|---|
| localStorage do renderer | Tema/coleção/sidebar/animações/banners | Entre reinícios, schema v1 |
| Memória do main/React | Projeto, rascunhos, dirty, trust, seleção atual, conexão e resultados em sessão | Perdidos no reinício; não é recuperação de sessão |
| `<userData>/workshop/arduino/` | Configuração, `tool.json`, downloads e sketchbook/bibliotecas | Disco local, isolado das pastas Arduino pessoais |
| `<userData>/workshop/d/` | Índices, cores e compiladores | Caminho curto para GCC; migração sem mesclar |
| `<userData>/workshop/builds/<UUID>/` | Artefatos, `build.log`, `result.json` | Sem retenção/limpeza automática ou histórico recarregável |
| Pasta escolhida do usuário | Arquivos reais de projeto | Salvos explicitamente, com guarda de hash |
| Destino de exportação escolhido | Cópias de firmware/logs/temas | Somente após ação do usuário |

Não há SQLite, serviço remoto, armazenamento de credenciais ou sincronização. Logs podem conter dados privados do ambiente e não são adequados a compartilhamento indiscriminado.

## 9. Segurança

### Controles implementados

- `src/main/index.ts`: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`; permissões negadas, novas janelas/navegações/webviews bloqueadas.
- `src/renderer/index.html`: CSP local, sem `unsafe-eval`; permite estilos inline e workers blob necessários à integração. `connect-src` ainda inclui WebSocket localhost de desenvolvimento também no HTML empacotado.
- `ipc.ts`: verifica WebContents esperado, frame principal e URL atual sem hash, antes de validar comando/payload estrito. Não confia somente em UI desabilitada.
- `workspace.ts`/schemas: paths relativos limitados, sem traversal/absoluto/ADS/backslash/controles/nomes Windows reservados; verifica realpath/lstat por componente, extensão, tamanho e links; gravação exclusiva/atômica e hash esperado.
- Execução: argumentos montados no main, `shell: false`, sem flags livres; timeouts/buffers, hashes de CLI, operação exclusiva, cancelamento por PID próprio. Confirmação para confiar projeto, selecionar CLI, instalar core/biblioteca e conectar serial.
- Hardware: enumeração passiva; sem HID write/USB control/flash; serial manual, porta enumerada, reserva e lock. Não instala drivers silenciosamente.
- Tema: schema estrito, sem strings de CSS arbitrárias, limite de bytes e coleção.

### Riscos e limites conhecidos

1. **Trust não é sandbox.** CLI, compiladores, receitas e hooks de projeto/core executam com permissões do usuário. Remover duas variáveis/famílias de ambiente não cria um ambiente hermético.
2. **Detecção automática executa versão.** A inicialização de IPC chama detecção, que pode executar CLI salvo/PATH sem a confirmação usada pela escolha manual. SHA identifica mudanças locais, não autenticidade; não há assinatura/pinning de fornecedor nem mínimo homologado.
3. **Filesystem não é fronteira contra processo local equivalente.** Verificações de links/hash reduzem risco, mas há janelas entre inspeção e uso. Compilador pode ler entradas externas legítimas e executar hooks após confiança.
4. **Logs/artefatos são locais, sem criptografia/expurgo automático.** Podem conter paths, fontes, números de série e saída de ferramentas; exportação precisa ser revisada antes de compartilhar.
5. **Cancelamento e ciclo de vida precisam de mais estresse.** Encerrar árvore foi exercitado, mas retorno de taskkill/concorrência de eventos, porta em abertura e falhas durante shutdown não possuem cobertura completa. Possíveis corridas listadas na seção 11 são observações estáticas, não incidentes reproduzidos.
6. **CSP pode ser endurecida por ambiente.** WebSocket localhost de dev continua permitido em produção; estilos inline são permitidos. Não foi realizada auditoria independente de segurança.
7. **Distribuição sem assinatura.** Portável Windows não possui assinatura digital nem mecanismo de auto-update com verificação. Não há promessa de compatibilidade universal de bindings.

Referências específicas: `docs/WORKSPACE_SECURITY.md`, `docs/TOOLCHAIN_MANAGER.md`. A documentação descreve confirmação de seleção manual; isso não deve ser interpretado como confirmação para todo caminho de detecção automática.

## 10. Validação

### Execução mais recente nesta tarefa

Ambiente Windows x64; stack instalada compatível com os manifests. Verificações executadas com instalação STM32 previamente autorizada e sem gravação de hardware:

| Comando | Resultado atual |
|---|---|
| `npm run lint` | Aprovado: 61 arquivos, sem correções/avisos |
| `npm run typecheck` | Aprovado, `tsc --noEmit` |
| `npm test` | **51 aprovados**, incluindo AVR e STM32 reais com CLI 1.5.1 e dados preparados explicitamente. Sem variáveis opt-in: 49 aprovados, 2 ignorados |
| `npm run build` | Aprovado: main, preload, renderer; inclui typecheck |
| `npm run test:e2e` | **5 aprovados, 1 ignorado**, com STM32/CLI 1.5.1. Cenário AVR opt-in executado separadamente com CLI 1.6.0: **1 aprovado**. Seis cenários distintos cobertos, sem declarar uma única suíte de seis |
| `npm audit --json` | Última consulta na preparação anterior: zero vulnerabilidades; não repetido nesta evolução, que não altera dependências |
| `npm run package` | Não executado nesta tarefa; há evidência histórica abaixo |

Build atual gerou aproximadamente 51,88 kB para main, 2,29 kB para preload, 1,19 MB no bundle renderer principal e 7,34 MB no chunk lazy do editor, além de workers/modos/fontes. São tamanhos de saída, não medição de memória ou tempo de inicialização. Bundles Monaco/fontes são relevantes para otimização futura.

Lint cobre `src`, `tests` e configurações listadas no script; não certifica scripts Python/MJS auxiliares ou documentos. TypeScript usa `strict: true` e `skipLibCheck: true`: passa nos tipos do projeto, não faz checagem integral interna das bibliotecas.

### Testes existentes e seu alcance

| Arquivo | Cobertura |
|---|---|
| `tests/themes.test.ts` | 16 casos: temas oficiais, schema/importação hostil/inválida/limites, contraste, preferências e corrupção |
| `tests/workshop.test.ts` | 19 casos: paths/IPC/versões, workspace real, conflito/links/hard links, processo Node real stdout/stderr/exit/cancel e serial mock UTF-8/exclusividade |
| `tests/toolchains.test.ts` | 14 casos: URLs/IPC/persistência/migração/versões/opções/consentimento/JSON/argumentos |
| `tests/stm32.integration.test.ts` | 1 caso opt-in: metadados reais BlackPill, build ARM, artefatos, memória e conferência ELF/arm-size |
| `tests/boards.e2e.ts` | 2 cenários: URLs/estado vazio e STM32 opt-in com opções/reinstalação/build USB CDC |
| `tests/arduino.integration.test.ts` | 1 caso opt-in: CLI/core reais, Blink, erro real, cancelamento e artefatos/memória |
| `tests/app.e2e.ts` | Electron real: isolamento, navegação, temas/Studio/import/export, preferências entre reinícios, movimento reduzido e layouts |
| `tests/banners.e2e.ts` | Modos fixo/minimalista/aleatório estável/rotação |
| `tests/workshop.e2e.ts` | Monaco/workspace reais, salvar/criar/buscar/substituir, dirty/trust, JSON worker, layout/cores, descoberta passiva, ausência de APIs perigosas |
| `tests/workshop-build.e2e.ts` | Opt-in: CLI/core preparados, confirmação/reinstalação de core, build e exportação reais por UI/IPC |

E2E usa perfis temporários e respostas programáticas para diálogos nativos; não é teste manual de clique nesses diálogos. Teste serial injeta `@serialport/binding-mock`; testes de parser usam strings sintéticas e não equivalem a build real. Resultados de layout são assertivas/capturas automatizadas, não nova auditoria visual manual completa nesta tarefa.

### STM32F401CCU6 — validação desta evolução

Arduino CLI **1.5.1**, STM32duino **3.1.0**, alvo real consultado Generic STM32F4 series → BlackPill F401CC. Blink Release passou pelo serviço real e, em E2E, pela UI/IPC com USB CDC selecionado. O teste de serviço usa USB none; não confundir os tamanhos entre configurações.

- Serviço, USB none: success/exit 0; Flash reportada **9.828/262.144 bytes**, SRAM estática **876/65.536 bytes**.
- Artefatos: BIN **10.260**, ELF **41.740**, HEX **28.943**, MAP **1.078.874 bytes**. ELF ARM/signatura e vetores BIN conferidos; arm-none-eabi-size confirmou .data 128 + .bss 748 = 876 bytes. Reserva de heap/stack: mais 1.540 bytes, sem medição em execução.
- E2E, USB CDC: compilação real success; captura mostrou Flash reportada **22.072/262.144** e SRAM **4.660/65.536 bytes**. Nenhum firmware foi gravado.
- JSON de consultas não apareceu no console de build; pacotes e compilação usam canais/exportações separados. URLs confirmadas persistiram após detect/reinício. Reinstalação gerou atualização automática das placas.
- Falha inicial por caminho longo GCC foi reproduzida e resolvida com caminho curto. No app, dados passaram para workshop/d com migração sem mesclar; perfis extremamente longos continuam sujeitos ao limite do compilador.

Fonte: `docs/BOARD_MANAGER_VALIDATION.md`, `tests/toolchains.test.ts`, `tests/stm32.integration.test.ts`, `tests/boards.e2e.ts`; resultados brutos ficam em `.workshop-validation/stm32/` e capturas locais em `artifacts/`, fora do Git. Foram revisadas visualmente capturas Board Manager/STM32 em 1280 px; E2E verifica ausência de overflow em 1280/1440/2560. Os testes existentes continuam cobrindo todos os temas.

### Evidência histórica e comparação com a execução atual

`docs/WORKSHOP_VALIDATION.md` registra no mesmo dia a validação Phase 02 com Arduino CLI **1.6.0**, Arduino AVR Boards **1.8.6**, FQBN **arduino:avr:uno**; 36 testes aprovados com integração, 4 E2E aprovados com build, `npm run test:arduino`, empacotamento e smoke Windows x64 do app 0.2.0. A cópia local `.workshop-validation/validation-results.json` foi consultada e confirma:

- Blink: success, exit 0; flash **924/32.256 bytes**, RAM **9/2.048 bytes**.
- Artefatos: HEX 2.615 bytes, ELF 14.420 bytes, BIN com bootloader 32.768 bytes, HEX com bootloader 3.972 bytes, EEP 13 bytes.
- Sketch com erro: failed, exit 1, diagnóstico real em `Broken.ino`.
- Cancelamento real: cancelled, exit 1, sem artefatos publicados.

Isso preserva o histórico original. A execução atual repetiu a integração AVR (incluindo erro/cancelamento) com CLI 1.5.1 e o E2E AVR com CLI 1.6.0; não equivale a garantia de todos os cores. CLI/core locais foram instalados com autorização anterior. Documentação histórica também registra verificação de checksum do download e detecção de CLI externo 1.5.1 sem substituí-lo. Esses binários e logs brutos não são compartilhados.

`docs/VALIDATION.md` é histórico explícito da versão 0.1.0/Phase 01 (16 testes/2 E2E), não a contagem atual. Executáveis 0.1.0/0.2.0 existentes em `release/` não permitem afirmar identidade com o fonte atual sem nova reprodução/hash de build; não foram reempacotados nesta tarefa.

### Validação física e lacunas

Somente enumeração passiva COM/HID/DFU foi repetida com bibliotecas nativas. Não há evidência de comunicação física RX/TX, loopback, hotplug sob carga, reset DTR/RTS, DFU positivo, flash, programador externo ou motor. Serial de produção precisa de bancada. Ainda faltam bibliotecas/core variados (incluindo compilação ESP32), Debug, atualização entre versões distintas e remoção confirmada de core reais, inspeção Flash, exportação/pausa serial pela UI, races/cancelamento em todas as fases, falhas de energia/disco, acessibilidade assistiva e outras plataformas.

## 11. Problemas conhecidos e dívidas técnicas

### Inconsistências confirmadas por leitura do código

| Achado | Fonte e consequência |
|---|---|
| About ainda diz Phase 01 e indisponibilidade de comunicação/ferramentas externas | `pages/Settings.tsx`; contradiz Workshop/Serial atuais |
| Páginas vazias usam texto genérico PHASE 01/fundação | `pages/Modules.tsx`; não descrevem corretamente a fase global |
| Home conserva editorial “Foundation Release 01” | `pages/Home.tsx`; é conteúdo estático, não versão real de `package.json` |
| Histórico e snapshot têm escopos diferentes | `docs/VALIDATION.md` preserva Phase 01; `docs/BASELINE_REVIEW.md` foi atualizado para descrever as decisões técnicas atuais |
| Topbar não reflete descoberta/conexão | `layouts/AppLayout.tsx`; indicador reservado não deve ser usado como estado operacional |
| Rastreabilidade Git recém-iniciada | A análise inicial encontrou uma pasta sem Git; a preparação de publicação inicializou `main`, sem histórico anterior do desenvolvimento |
| Relatórios de auditoria de épocas diferentes | `audit-report.json` raiz é histórico inicial; `docs/npm-audit.json` é snapshot posterior. Resultado atual está na seção 10; não usar o primeiro como audit vigente |

### Limitações funcionais e operacionais

- Não há flash, configuradores ou protocolos de dispositivos; Project Mode só edita. Interfaces TypeScript e botões futuros não constituem integração.
- Sessão/rascunhos/trust não são restaurados; não há watcher/diff para conflito externo, rename/delete, recentes ou recuperação de crash. Conflito de hash exige resolução manual.
- Histórico de builds não é recarregado; diretórios crescem sem retenção. Logs são truncados e o log por build perde interleaving stdout/stderr. Memória e diagnósticos dependem de formatos textuais limitados.
- Problema clicado não navega à linha/coluna. Make/CMake recebem destaque shell; não há análise semântica C/C++.
- Sem instalador/remoção gerenciada do CLI, controle de versões paralelas do executável ou validação semântica mínima de compatibilidade do CLI. JSON externo é interpretado com validação parcial de estrutura.
- Binário sem assinatura e ícone próprio; `npmRebuild: false` depende de prebuilds homologados. Não há CI do projeto identificada para reproduzir os checks automaticamente.
- Scripts auxiliares ignorados e clones de pesquisa permanecem no diretório local; não integram o produto nem o contexto compartilhado.

### Pontos de revisão estática, ainda sem reprodução de falha

Estes itens são riscos deduzidos do fluxo, não bugs confirmados por teste:

1. `controller.ts` mantém `lastResult/lastDirectory` do adapter ao trocar projeto; UI limpa sua exibição, mas `state()`/exportação podem continuar associados ao build anterior. Associar resultado ao projeto e invalidar consistentemente.
2. A promessa de inicialização agora é descartada se rejeitar, permitindo nova tentativa. Falhas persistentes de configuração/rede ainda devem ser apresentadas e diagnosticadas.
3. `WorkshopProvider.tsx` não usa o `busy` inicial retornado por `state()` como fonte persistente; UI deriva busy de requisições pendentes. Revisar recarga do renderer durante operação no main.
4. `ProcessRunner` agora confere a identidade do child antes de limpar a referência em error/close; ainda não confirma sucesso de taskkill como término garantido. Revisar cancelamento entre fases do build.
5. Conexão serial em abertura e fechamento da janela precisam de teste de ciclo de vida: `serial.path` indica conexão aberta, não necessariamente uma abertura pendente.
6. Monaco usa preservação de modelos/view state sem descarte explícito de todos os modelos ao fechar abas; medir retenção de memória em sessões longas.
7. Theme Studio não protege rascunho ao sair da rota/fechar app; arquivo Workshop possui proteção diferente.

Esta evolução corrigiu recuperação da promessa de inicialização e guarda da identidade do child durante o trabalho de Board Manager; os demais pontos permanecem pendentes.

## 12. Próximos passos e dependências

Recomendações baseadas no estado encontrado; não representam compromissos aprovados ou implementação existente.

| Prioridade | Trabalho | Dependência/critério de conclusão |
|---|---|---|
| 1 | Manter rastreabilidade e adicionar CI de checks | Git inicializado em `main`, repositório público definido; CI lint/tipos/test/build e Windows E2E ainda ausente |
| 1 | Corrigir textos de fase e disponibilidade | Alinhar About, EmptyModule, Home e avaliação histórica ao produto sem anunciar módulos inexistentes |
| 1 | Revisar estado/cancelamento/ciclo de vida | Testes para último build por projeto, inicialização falha/retry, reload busy, abertura serial/close, cancelamento entre fases |
| 1 | Validar serial em bancada | Dispositivo conhecido e autorização para abrir porta; RX/TX, UTF-8, DTR/RTS, hotplug, concorrência e taxas diversas |
| 2 | Recuperação e ergonomia de projeto | Sessão/recentes, política de trust, descarte de modelos, watcher e fluxo explícito de conflito/diff |
| 2 | Histórico/retenção de builds e logs | Associar ao projeto/configuração, recarregar metadata, preservar ordem dos streams, limpar com política explícita |
| 2 | Ampliar validação Arduino | Debug, instalação de bibliotecas, versões/cores adicionais, falhas de rede/disco/hash e JSON de respostas |
| 2 | Endurecer resolução de ferramentas/CSP | Definir política de execução automática do PATH, compatibilidade de versões e CSP separada de produção |
| 3 | Instalador gerenciado de toolchains | Manifesto oficial de versões/hashes/licenças/posse, download consentido, remoção só de conteúdo gerenciado |
| 3 | Adaptadores Project Mode | Política de execução confiável, tools resolvidas, coleta/cancelamento/testes reais por PlatformIO/CMake/Make; não converter projetos automaticamente |
| 3 | LSP C/C++ | Integração clangd/compile_commands, lifecycle e diagnósticos reais antes de anunciar autocomplete |
| 3 | Firmware Manager e flash | Catálogo/proveniência/compatibilidade/checksums, ferramenta validada, reserva de dispositivo, confirmação e bancada antes de habilitar Upload |
| 4 | Integrações de firmware externo e motores | Estudo separado de licença, MCU/memória/pinagem/USB, protocolo e segurança física; nada disso está pronto |
| 4 | Distribuição e qualidade visual | Ícone/assinatura, otimização de bundles/fontes, auditoria assistiva e matriz de plataformas/prebuilds |

Bloqueios concretos: hardware apropriado ainda não validado; toolchain/core precisam de preparação explícita para testes opt-in em outra máquina; adaptadores futuros não possuem implementação. O pacote de contexto contém documentação, não fonte completo nem dependências; outro assistente precisará dos arquivos referenciados para revisar/alterar código.

Roadmap existente: `docs/EMBEDDED_DEVELOPMENT_ROADMAP.md`. **Não existe `ROADMAP.md` na raiz.**

## 13. Estado do Git e integridade desta entrega

- Branch atual: **main**, rastreando origin/main.
- Repositório: [imbluezera/DSW-Hub](https://github.com/imbluezera/DSW-Hub), público.
- Commit-base anterior a esta evolução: `7f0f4fd7fe3c13e10c7def18c88dc6dc285f9ca6` — Initial DSW Hub 0.2.0 source and documentation.
- Atualização de publicação: implementação Board Manager/IPC/preload/processos/provider/Workshop/console/CSS, testes de regressão, novos testes/fixture e documentação. Este documento é incluído no próprio commit da atualização; consulte `git log -1 --oneline` para seu hash final, evitando referência circular.
- Sem alteração de package.json/package-lock.json, dependências, temas oficiais ou formato .dswtheme. Nenhuma API de upload foi adicionada.
- Toolchains/artefatos/perfis/logs/capturas e contextos locais continuam ignorados. Testes usam perfis isolados, não alteram o perfil real do usuário.
- A análise inicial sem Git e o primeiro push são histórico anterior; não representam o estado atual da pasta.

Consulte `git status --short --branch` e `git diff --stat` para a lista exata posterior a este snapshot. O commit acima pode ficar histórico após novas alterações.

### Conteúdo compartilhável

`DSW_HUB_CONTEXT/` contém cópias de `PROJECT_STATUS.md`, `README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `THEME_FORMAT.md`, `THIRD_PARTY_NOTICES.md`, `package.json` e toda a documentação de `docs/`, mais manifesto de integridade. O pacote local pode ser atualizado separadamente; a fonte de verdade deste snapshot é este documento e os arquivos atuais do projeto. `ROADMAP.md` não foi inventado: o roadmap existente segue em `docs/`.

São excluídos `node_modules`, fonte completo, executáveis, ferramentas/core, `.env`, credenciais, logs brutos, perfis, capturas e referências clonadas. As cópias são verificadas para caminhos pessoais e padrões de segredos; se houver sanitização, ela fica restrita às cópias e é registrada no manifesto. Nomes/avisos de autoria pública de dependências permanecem como atribuição de licença.

O ZIP é um pacote de contexto para planejamento/arquitetura, **não um backup compilável**. `package-lock.json`, testes, código e textos completos de `licenses/` não fazem parte da lista solicitada; `THIRD_PARTY_NOTICES.md` referencia esse material no projeto original.
