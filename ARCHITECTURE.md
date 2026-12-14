# Arquitetura — Community Foundation 0.3.0

## Direção oficial e arquivo

O DSW Hub deixou de ser IDE. A direção é catálogo comunitário → hardware/documentação → variantes pré-compiladas → instalação por adaptador homologado → configurador/testes reais. A IDE completa e seus testes estão no tag local archive/workshop-ide-2026-12-04, commit 2c6a0f20d1902d8adb47872c53b04a80f8fac153. Refatoração na branch refactor/community-projects; nenhum histórico foi reescrito.

## Processos e fronteiras

Atualização Wheel Standard: `shared/wheel.ts` define allowlist semântica, schema de perfis/valores e decoder HID; `main/hardware/openffboard.ts` implementa independentemente o protocolo público texto e fila limitada; `main/hardware/wheel.ts` compõe identificação/configuração/diagnóstico e HID somente leitura. IPC `wheel*` tem operações nomeadas e schemas estritos, sem transporte ou caminhos genéricos. `WheelConfigurator` integra o Device Center. A sessão compartilha SerialMonitorService/PortRegistry com o monitor, com proprietário `wheel-standard`; não há segundo serviço serial. Leitura HID é opt-in manual, sem output/feature reports nem associação automática CDC/HID. Perfis locais têm chave/schema próprios e aplicação explícita. Veja docs/WHEEL_STANDARD_INTEGRATION.md; as afirmações posteriores de ausência de configurador/HID ativo descrevem a fundação anterior.

- src/main/index.ts: janela única, Electron sandbox/contextIsolation e Node desligado no renderer; permissões negadas, navegação/webviews/janelas externas bloqueadas. Serial ativa exige revisão antes de fechar.
- src/main/ipc.ts: único roteador dsw:hub, schemas estritos, comando conhecido, WebContents e mainFrame/URL conferidos; eventos dsw:hub-event.
- src/main/hub.ts: composição dos serviços compartilhados, consentimento serial e reconciliação de portas.
- src/preload/index.ts: window.hub apenas com operações nomeadas. Sem window.workshop, build, readFile, upload, shell ou invoke genérico.
- src/shared/api.ts: contratos IPC/serial/log; src/shared/hardware.ts: snapshots, categorias, contagens e diagnóstico redigido.

Hardware e serial não dependem de CLI, índices Arduino ou inicialização de compiladores. Não há rede de catálogos em execução. Abrir o GitHub/documentação externa requer ação do usuário e URL vinda do registro validado, não uma URL genérica enviada pelo renderer.

## Serviços preservados

HardwareDiscovery foi ampliado e movido para src/main/hardware/hardware.ts; serial e PortRegistry para src/main/hardware/serial.ts. Um monitor por janela, intervalo mínimo 2,5 s entre scans, refresh coalescido, timeout por provider e no máximo uma chamada nativa pendente por fonte. Erros mantêm observações antigas como desconhecidas, sem afirmar desconexão. O monitor fecha com a janela.

PortRegistry e lock do SerialPort mantêm posse exclusiva. Seleção é estado em memória do HardwareProvider compartilhado por Device Center, Firmware Manager e Ferramentas. Não existe reconexão ou transmissão automática. Nenhuma configuração pessoal é migrada/apagada.

ProcessRunner foi preservado em src/main/services/process-runner.ts para ferramentas futuras: spawn sem shell, argumentos internos, limites/timeout e cancelamento por PID próprio. Não é alcançável por manifestos nem pelo renderer nesta entrega.

## Registry e instalação

src/registry/projects.json é um catálogo local de quatro integrações planejadas, validado por src/shared/projects.ts. Manifestos contêm metadados, hardware, componentes, documentação, pinagem, opções, releases/variantes, métodos e estado de validação. IDs/referências/combinações/regiões são conferidos. Texto não é avaliado como código. ProjectRegistrySource prepara uma futura fonte remota; não existe sincronizador GitHub implementado.

ProjectDetails é um layout por seções existentes. FirmwareFlow usa somente variantes publicadas, sem compilar. FirmwareManager no main resolve o mesmo registro e confere arquivo escolhido por diálogo, tamanho, SHA-256 e cabeçalho básico; nenhum caminho é aceito do renderer. Integridade não autentica mantenedor nem comprova compatibilidade física.

src/main/firmware/flash.ts preserva contratos de adaptadores. A lista validada está vazia; não existe upload IPC, execução de gravador, download gerenciado, instalação de ferramenta ou gravação. Adaptadores futuros compartilham HardwareDiscovery/PortRegistry e resolvem parâmetros no main, nunca comandos comunitários.

## Interface e persistência

ThemeProvider → HardwareProvider → HashRouter → AppLayout. Sidebar: WORKSPACE, DISCOVER, COMMUNITY, SYSTEM. Ferramentas contém o Serial Monitor. Rotas /workshop e /boards não implementam IDE e caem no fallback.

Theme Engine/Studio, seis temas, banners, fontes locais, Button/Input/Dialog e localStorage dsw-hub.preferences.v1 preservados. Hardware, seleção, registros seriais e leituras ficam só na sessão. Não há banco, conta, servidor ou perfil remoto. Preferências anteriores continuam válidas; não existem novos tokens de tema.

Gamepad API é backend de leitura explícita no renderer, separado da enumeração nativa. Eixos/botões genéricos e D-pad apenas para mapping standard; sem atuadores, graus ou raw HID inventados. Não há associação automática entre slots Chromium e interfaces HID de mesma VID/PID.

## Documentos específicos

PROJECT_MANIFEST.md, FIRMWARE_MANAGER.md, FLASH_ADAPTERS.md, HARDWARE_ARCHITECTURE.md, DEVICE_CENTER.md, CONTROLLER_TESTER.md e DEVICE_CONFIGURATORS.md em docs/. Validação atual em docs/HARDWARE_VALIDATION.md e PROJECT_STATUS.md. Documentos de Workshop/Board Manager são históricos.
