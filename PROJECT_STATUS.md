# DSW Hub — estado real do projeto

## Design do configurador · 14/12/2026

Branch `feature/wheel-standard-design`: painel de direção com volante SVG original DSW, ângulo calculado a partir do X HID e rotação confirmada, slider e presets de rotação abaixo. Sem encoder pronto/amostra HID recente, a direção fica indisponível; movimento reduzido mantém a arte estática e preserva leitura numérica. Sete barras auxiliares com seleção de canal ADC/ADS1115 e botões Min/Máx que abrem edição numérica dos limites reais. Alterações continuam em rascunho até aplicação explícita em RAM, usando o mesmo adapter/validação; nenhuma captura de HID é apresentada como ADC bruto. Configurações avançadas e monitor bruto ficam recolhidos, com controles de início HID acima dos painéis.

Lint/typecheck/build e 42 testes unitários passaram. Cinco cenários E2E passaram (banner repetido após uma falha intermitente de temporização), incluindo direção positiva/negativa, leitura vencida, limites, mapa, teclado, perfis e movimento reduzido em **fixture simulada**. Capturas 1280–2560 sem overflow; revisão visual realizada. A comunicação física não foi repetida para esta mudança de interface; a validação USB abaixo pertence à entrega anterior. Temas, schemas, IPC e firmware preservados.

## Atualização · Wheel Standard · 14/12/2026

Branch `feature/wheel-standard-integration`: primeira integração funcional com DSW Wheel Standard **0.4.0-exp2 / OpenFFBoard 1.17.1**. Esta seção substitui as afirmações abaixo de ausência de configurador, abertura HID e parâmetros. O restante descreve a entrega Community Foundation anterior.

- Device Center oferece conexão CDC manual confirmada, identificação por `sys.hwtype`, `sys.swver` e comando Standard de mapa; VID/PID 303A:4005 é somente candidato experimental compartilhado.
- Adapter implementado independentemente sobre contrato público, fila CDC de uma transação, respostas correlacionadas/fragmentadas, limite de buffer e timeout com bloqueio até reconectar. Reutiliza SerialMonitorService e PortRegistry; TX manual do monitor é recusado durante a reserva do configurador.
- 56 parâmetros legíveis: rotação/inversão, ganhos de eixo/efeitos, filtros, ADC/ADS1115, sete mapas auxiliares e limites de dez canais analógicos. Escrita explícita em RAM com validação no main e leitura de confirmação; falha parcial não é apresentada como sucesso. Centralização exige encoder pronto e atuação lógica desabilitada. Nenhum comando de habilitação de motor é emitido.
- Diagnósticos encoder/PID/modo/recursos/armazenamento/timing consultados no máximo a cada 3 s em foco / 15 s fora de foco; backoff em erro. HID direto via node-hid é iniciado/encerrado manualmente, somente entrada ID1 de 24 bytes (25 com ID), oito eixos signed16 e 64 botões. Nenhum output/feature report. HID/CDC não são associados automaticamente: Windows apresenta identificadores distintos; seleção HID exige confirmação própria.
- Perfis locais versionados/estritos, até 20, armazenados em chave própria sem migrar preferências/temas. Revisão e aplicação separadas; sem reaplicação automática ao abrir ou reconectar. Defaults fora da faixa SET e calibrações min>=max são omitidos com aviso. Nenhum save/autocal é enviado.
- **Validação executada:** lint, typecheck, build, 42 testes unitários; E2E anteriores aprovados e novo E2E simulado de escrita/perfis/teclado aprovado. Capturas 1280/1920/2560 sem overflow; revisão visual realizada. Cenário físico opt-in aprovado nesta sessão, com autorização explícita CDC/reset/HID somente leitura: 65 consultas, 56 parâmetros, oito eixos/64 botões. Identidade exp2/1.17.1, persistência indisponível, modo numeric-only-disabled, MT6701 ready=0. Nenhuma escrita de parâmetro, centralização ou atuação física testada na placa.
- Testes simulados de fila/adapter cobrem exclusividade, SET/GET, ERR, timeout, identidade incompatível, remoção e erro de provider; não certificam sensores/calibração elétrica. `sys.save` permanece ERR; `apin.autocal` indisponível; sem firmware alterado/regravado, driver, push ou publicação. Nenhum firmware/toolchain distribuído; créditos existentes preservados, nenhuma dependência adicionada.

Detalhes e uso: [Wheel Standard](docs/WHEEL_STANDARD_INTEGRATION.md).

Verificação final desta entrega: lint/typecheck/build aprovados, **42 testes unitários e 6 E2E aprovados**, incluindo o cenário físico opt-in somente leitura. Perfis, escrita e teclado são testes simulados; o cenário físico não modifica parâmetros. Capturas finais inspecionadas em 1280 e 2560, com verificação automatizada também em 1920.

**4 de dezembro de 2026 · v0.3.0 · Community Foundation**

Snapshot do código atual na branch refactor/community-projects. A direção mudou oficialmente: o Hub não é mais IDE. O firmware é desenvolvido/compilado externamente; o aplicativo prepara catálogo, instalação futura, configuração e diagnóstico acessíveis a usuários finais. O novo briefing substitui as exigências anteriores de Workshop/FQBN/compilação na versão principal.

## 1. Visão geral

- Pacote dsw-hub, produto DSW Hub, licença MIT; package.json/package-lock.json v0.3.0.
- Stack: Electron 45.6.0, React/React DOM 19.3.1, TypeScript 7.0.2, electron-vite 6.0.0/Vite 8.4.1, Tailwind 4.3.5, Radix, Lucide, Zod, SerialPort/node-hid/USB.
- Funcional: fundação visual, catálogo local validado, detalhes condicionais, fundação Firmware Manager, Device Center compartilhado, monitor serial e testador de entradas para controles expostos pelo Chromium.
- Não há firmware distribuído, gravador validado, configurador específico, servidor, conta, sincronização remota ou protocolo de motor. Nenhuma escrita de firmware/driver/FFB foi realizada.

## 2. Estrutura e responsabilidades

```text
src/
  main/
    index.ts                     janela, isolamento, encerramento
    ipc.ts                       dsw:hub validado, diálogos e ações específicas
    hub.ts                       composição de hardware, serial e integridade
    hardware/hardware.ts         HardwareDiscovery existente, ampliado/movido
    hardware/serial.ts           SerialMonitorService e PortRegistry preservados
    services/process-runner.ts   executor preservado, sem acesso pelo renderer
    firmware/manager.ts          inspeção/hash de arquivo selecionado
    firmware/flash.ts            contratos, zero adaptadores validados
  preload/index.ts               window.hub, sem API IDE ou transporte genérico
  registry/{projects.json,index.ts} catálogo local validado
  shared/{api,hardware,projects,configurators}.ts
  renderer/
    layouts/AppLayout.tsx        navegação aprovada e contagem real
    pages/                      Home, DeviceCenter, ProjectCatalog/Details,
                                FirmwareManager, SerialMonitor, Modules,
                                ThemeStudio, Settings
    hardware/                   provider, seletor, feedback, leitor Gamepad,
                                ControllerTester e CSS semântico
    themes/, banners/, storage/ fundação visual preservada
    components/                 arte, cartões e Button/Input/Dialog
    data/projects.ts            exporta o registry, sem catálogo fictício separado
```

Testes atuais em tests/; docs/ contém arquitetura atual e históricos explicitamente marcados. fixtures/Blink e metadata antiga permanecem como referências históricas, não são usadas para compilar no produto. Node_modules, out, release, artifacts, test-results, .research e .workshop-validation continuam ignorados. Projetos/firmwares/toolchains pessoais não foram apagados.

A IDE anterior está no tag local **archive/workshop-ide-2026-12-04**, apontando para **2c6a0f20d1902d8adb47872c53b04a80f8fac153**. Fonte/testes/lockfile anteriores são recuperáveis por Git; nenhum histórico foi reescrito.

## 3. Funcionalidades e classificação

“Testada” indica o escopo descrito, não certificação universal. Simulações são explicitamente identificadas; não são evidência de compatibilidade física.

| Funcionalidade | Estado | Evidência/limite |
|---|---|---|
| Shell, navegação, fontes/arte local | Implementada e testada | AppLayout, E2E e capturas |
| Seis temas oficiais, Studio, import/export e persistência | Implementada e testada | temas/preferências inalterados; 16 testes e E2E |
| Banners manual/fixo/aleatório/rotação/minimalista | Implementada e testada | Hero preservado e E2E |
| Registry local, schema, IDs, referências e variantes | Implementada e testada | shared/projects.ts; fixtures unitários |
| Catálogo de quatro integrações | Planejada | Registros planned, sem firmware/BOM/pinagem inventados |
| Detalhes por seções existentes | Implementada e testada | ProjectDetails e teste de escape/seções ausentes |
| Formulários de versão/opções/placa/método e resolução exata | Parcialmente implementada | Fundação pronta; catálogo inicial não tem releases. Resolver testado com dados TEST ONLY |
| Arquivo local, tamanho/SHA e cabeçalho básico | Implementada e testada | FirmwareManager, arquivo de teste real em pasta temporária; não é firmware comunitário homologado |
| Download/cache de firmware, sincronização GitHub | Planejada | Fonte/contratos, sem implementação ou servidor |
| Flash adapters e instalação de gravadores | Planejada | Lista vazia; nenhuma API de upload ou botão habilitado |
| Descoberta COM/HID/DFU e polling compartilhado | Implementada e testada | Enumeração nativa passiva + providers injetados |
| Correlação de interfaces | Implementada e testada | Série/VID/PID ou endereço USB; não prova identidade física/firmware |
| Identificação ST-LINK por descritores | Implementada, mas não testada fisicamente | Exige VID ST + fabricante/nome; não habilita gravação |
| Device Center, filtros e diagnóstico redigido | Implementada e testada | Normalização/redação unitária; navegação real |
| Seleção serial compartilhada entre páginas | Implementada e testada | Device Center → Ferramentas; cancelamento antes de abrir COM real |
| Serial RX/TX/exclusividade/desconexão | Implementada e testada | Serviço com binding-mock; nenhuma COM física aberta |
| Gamepad API com eixos/botões e D-pad padrão | Implementada e testada | Variações por API simulada rotulada; compatibilidade física EMC não validada |
| POV bruto/HID raw/DirectInput helper | Não implementada | Sem adivinhar eixos como hat ou graus |
| Configuradores/protocolos/calibração/backup | Planejada | Contratos/capacidades, lista validada vazia |
| EMC FFB V2, OpenFFBoard, Odrive-Wheel, FreeJoy/DSW firmware específicos | Não implementada | Nenhum protocolo ou comando especulativo |
| IDE/Monaco/Board Manager/build/FQBN | Descontinuada da versão principal | Preservada no tag de arquivo, fora de navegação/bundle/API |

## 4. Interface e Design System

Navegação: WORKSPACE (Início, Dispositivos, Firmwares), DISCOVER (Projetos DIY, Ferramentas), COMMUNITY (Comunidade, Discord, GitHub), SYSTEM (Theme Studio, Configurações). Serial Monitor em /tools e /tools/serial. /workshop e /boards caem no fallback; não são rotas de IDE ocultas.

Rotas adicionais: /, /devices, /firmwares, /firmwares/:id, /projects, /projects/:id, /community, /discord, /github, /themes, /settings e fallback. GitHub oficial usa https://github.com/imbluezera/DSW-Hub via operação específica; Discord não foi inventado.

Akai padrão e seis temas, Studio, schema .dswtheme v1, limite 32 KiB, localStorage dsw-hub.preferences.v1 e banners preservados sem migração. src/renderer/themes, banners e storage/preferences.ts não sofreram mudanças funcionais. Nenhum novo token. Novos componentes usam cores semânticas, superfícies/bordas/fontes existentes. Metadados comunitários são texto escapado; imagens são ilustrações locais rotuladas.

Device Center informa interfaces e qualidade da descoberta, não conta teclados/mouses como jogos. Topbar mostra interfaces HID de jogos e seriais quando suas fontes estão disponíveis. Informações ausentes permanecem ausentes; falha não aparece como “nenhum controle”.

## 5. Hardware e comunicação

HardwareDiscovery foi reutilizado/movido, não duplicado. Uma instância no main inicia descoberta passiva, scan mínimo a cada 2,5 s, refresh coalescido e timeout de 3 s por fonte. A chamada nativa ainda pendente não é duplicada. HardwareSnapshot compartilha revisão, timestamp, saúde por fonte, interfaces e warnings; até 512 observações, incluindo desconexões recentes.

HID: Usage Page 1 e usages 4/5/8 classificam jogos; demais HIDs ficam em outras interfaces. USB: DFU por classe 0xfe/subclasse 1. ST-LINK depende de combinação de descritores, não de MCU isolado. Não há abertura de HID, feature report, USB claim/controlTransfer ou identificação de firmware.

Correlação por VID/PID+série não vazia/não zerada ou endereço USB; outras interfaces permanecem não resolvidas. Descritores podem ser clonados e endereços mudar. Nenhuma associação presumida entre slots Chromium e HID. IDs opacos mudam por sessão.

Serial: abertura manual confirmada, validação de porta enumerada, PortRegistry e lock do driver. Seleção não abre conexão. RX UTF-8 e TX manual; logs limitados a 2.000 registros/524.288 caracteres. Desconexão de uma fonte saudável reconcilia a sessão; erro de provider mantém estado desconhecido. Uma tentativa concorrente recusada não libera a reserva de outro monitor. Nenhum configurador/gravador disputa portas atualmente.

## 6. DSW Workshop e transição

Descontinuados/removidos da versão principal: Monaco, editor/explorer/abas/fontes, Workspace Trust de compilação, toolchains/cores/bibliotecas manuais, Arduino CLI interativo, Board Manager, seleção FQBN, compilar/exportar build e navegação DEVELOPMENT. Não há compilação automática substituta.

Preservados/reutilizados: ProcessRunner, serviços de hardware/serial, exclusividade, fronteiras IPC, componentes e fundação visual. Histórico IDE completo no tag de arquivo. A versão principal não precisa inicializar o CLI para descobrir dispositivos.

Compilação anterior STM32duino 3.1.0/GCC 14.2.1: agente registrou Flash 9.828 e SRAM 876 bytes; o usuário relatou Flash 9.824/SRAM 876 e BIN/HEX/ELF/exit 0. São execuções anteriores distintas, não resultados da versão 0.3.0, nem firmware de volante pronto.

## 7. Dependências e licenças

Removidas diretamente: monaco-editor 0.58.0 e @monaco-editor/react 4.7.0. O lockfile perdeu também @monaco-editor/loader, @types/trusted-types, @vscode/diff, dompurify, marked e state-local: **oito entradas de pacote removidas**. Nenhuma biblioteca nativa de controles foi adicionada.

Principais dependências mantidas: React/react-dom 19.3.1 MIT; router 7.18.7 MIT; Zod 4.6.7 MIT; Radix Dialog 1.3.1/Slot 1.5.0 MIT; Lucide 1.87.0 ISC; CVA 0.7.1 Apache-2.0; clsx 2.1.1/tailwind-merge 3.7.3 MIT; fontes Fontsource Barlow/Inter/IBM Plex 5.3.0 e Noto JP 5.3.1 OFL-1.1. SerialPort 13.0.0 MIT, node-hid 3.4.0 com avisos MIT/X11/BSD/hidapi preservados, USB 3.3.1 MIT (node-usb-rs/nusb). Prebuilds Node-API mantidos, npmRebuild:false.

Tooling: Electron 45.6.0/electron-vite 6.0.0/electron-builder 26.18.0/Vite 8.4.1/Tailwind 4.3.5, Biome 2.6.10, Vitest 5.1.2 e Playwright 1.65.2. Licenças completas/inventário atualizado de 420 pacotes encontrados em licenses/DEPENDENCIES.md e THIRD_PARTY_NOTICES.md. Arquivos de licença históricos não implicam dependência de runtime. Firmware comunitário ainda não foi redistribuído.

## 8. Arquitetura, contratos e armazenamento

ThemeProvider → HardwareProvider → HashRouter → AppLayout. Main tem HubController, HardwareDiscovery, SerialMonitorService/PortRegistry e FirmwareManager; preload expõe somente window.hub. ProcessRunner existe para extensões futuras, sem endpoint de execução.

Doze operações IPC: state, hardwareState, hardwareRefresh, copyHardwareDiagnostics, openOfficialRepository, openProjectResource, serialConnect, serialDisconnect, serialSend, serialClear, exportSerialLog, inspectArtifact. Eventos: hardware, serial, serial-state e contrato de log. Sem build, upload, filesystem, invoke, instalação de ferramenta ou comandos de manifestos.

ProjectManifest v1 valida dados, IDs/referências, combinações e memória. resolveVariant só encontra artefatos explicitamente publicados. FirmwareManager resolve IDs no registro do main, abre diálogo e confere arquivo; retorna integridade, nunca autorização para gravar. FlashAdapter/FlashToolIdentity/FlashProgress são contratos; lista validada vazia. DeviceConfigurator declara capacidades, sem implementações.

Persistência visual permanece em localStorage existente. Hardware/seleções/sessões são memória; catálogo é JSON local empacotado. Projetos/toolchains antigos não são lidos, migrados ou apagados pela versão nova. Não há banco remoto ou autenticação.

## 9. Segurança

ContextIsolation/sandbox/webSecurity ligados, nodeIntegration desligado. Remetente/mainFrame/URL e payload estrito validados em cada IPC. Sem API antiga window.workshop. Permissões Electron negadas; links externos só por operações específicas com URLs HTTPS do registro validado ou GitHub fixo.

Manifestos não aceitam comandos, shell, flags, caminhos arbitrários ou HTML executável. Inspeção local exige metadata/variante compatíveis antes do diálogo; tamanho até 64 MiB, leitura limitada, SHA-256 e cabeçalho básico. Hash não autentica mantenedor nem valida segmentos/endereço real de imagem. Download/assinatura/gravadores exigem projeto posterior.

Diagnóstico oculta por padrão IDs/path/série/PNP e erros potencialmente sensíveis; usuário pode incluir explicitamente. Porta COM/VID/PID e nomes descritivos permanecem funcionais. Logs/capturas locais podem conter identificadores e não são publicados automaticamente.

Gamepad copia apenas entradas; sem acesso a atuadores no modelo, FFB, força, comandos de motor, calibração ou protocolo especulativo. Não há instalação de drivers, remoção de proteções ou gravação.

## 10. Validação

Resultados executados: lint aprovado em 63 arquivos, type checking aprovado, **32 testes Vitest aprovados** e **4 cenários Playwright/Electron aprovados**. Build main/preload/renderer aprovado (aproximadamente 35,23 kB / 1,31 kB / 1,17 MB de JS principal, sem chunks Monaco); npm audit retornou zero vulnerabilidades na consulta desta data. Empacotamento não foi repetido. Revisão visual do Device Center e Firmware Manager encontrou alinhamento de checkbox e breadcrumb herdado, corrigidos antes da entrega. Detalhes em docs/HARDWARE_VALIDATION.md.

Testes atuais: themes (16), communication (3), hardware (8), projects (5) incluindo timeout: **32 aprovados**. E2E: app/themes, banners e dois cenários community (um nativo passivo e um Gamepad simulado). Versões IDE dos testes permanecem no tag, não na suíte atual.

Enumeração nativa observada no E2E passivo: 1 interface HID de jogos, 1 serial, 0 DFU; fontes saudáveis. A interface de jogos se declara **vJoy - Virtual Joystick**, um dispositivo virtual já existente no sistema, não um volante físico validado ou uma simulação produzida pelo Hub. Nenhuma COM física aberta; confirmação foi cancelada. Variação de eixos/botões/desconexão do testador é explicitamente simulada, não comprovação de leitura física EMC FFB V2.

Não repetidos: package/portável, serial físico, driver/hotplug de bancada, DFU/programador positivo, gravação, motor/FFB, configuradores, macOS/Linux, acessibilidade assistiva completa. Compilações antigas não são testes da versão atual.

## 11. Limitações e dívidas

- Quatro integrações apenas planejadas; origem/autoria/licença não confirmadas, sem releases/BOM/pinagem. Não instalar nada a partir delas.
- FirmwareFlow e verificação positiva foram exercitados por fixtures de teste. Sem firmware comunitário real, download gerenciado, assinatura de catálogo ou adaptador.
- Parser de cabeçalho não interpreta todos os registros/segmentos para gravação segura. Compatibilidade física precisa de validação independente.
- Gamepad API não cobre universalmente volantes/pedais; bruto/POV/hats e calibração podem não ser expostos. Detecção HID é separada. Dispositivos idênticos não têm identidade física garantida pela API.
- Correlação por descritores é provisória; não é inventário físico autenticado nem identificação de firmware.
- Polling tem latência e timeout; não é notificação OS instantânea. Histórico só em memória, até 512 observações.
- Sem CI própria, assinatura digital, auto-update, testes completos fora de Windows ou bancada. Prebuilds precisam de validação por plataforma.
- Documentos IDE estão preservados e marcados históricos; comandos deles não se aplicam à versão principal. Contextos ZIP antigos devem ser regenerados antes de compartilhamento como snapshot atual.

## 12. Próximos passos

1. Confirmar primeiro projeto/placa/método, fonte/licença, artefatos e recuperação.
2. Implementar um gravador com ferramenta de origem/versionamento/hash conhecidos, validação completa de imagem/dispositivo, reserva, confirmação, cancelamento e teste controlado. Não gravar o volante nesta etapa.
3. Preencher um manifesto real e documentar hardware/BOM/pinagem; escolher configurador com protocolo suportado.
4. Definir distribuição/cache/assinatura antes de sincronização GitHub; nenhum servidor próprio.
5. Testar EMC FFB V2 por USB somente leitura com potência do motor desligada; se Chromium não expuser entradas, registrar limitação e avaliar backend nativo adicional.
6. CI Windows, assinatura, bancada serial/hotplug, acessibilidade e plataformas. Consulte ROADMAP.md.

## 13. Git e integridade

- Branch de trabalho: **refactor/community-projects**, criada especificamente para esta mudança.
- Referência de arquivo local: **archive/workshop-ide-2026-12-04**, commit **2c6a0f20d1902d8adb47872c53b04a80f8fac153**.
- Último commit-base antes da refatoração: 2c6a0f2, Add multi-family Board Manager and validate STM32 builds, publicado anteriormente em origin/main.
- Esta evolução tem alterações não commitadas de fonte, testes, catálogo, dependências e documentação; não foi automaticamente enviada ao GitHub. Nenhum histórico foi reescrito.
- Alterações parciais de hardware iniciadas antes do novo briefing foram preservadas/adaptadas nesta branch. Serviços úteis foram movidos, e a IDE está recuperável no arquivo.
- Projetos, arquivos, firmwares, perfis e toolchains pessoais não foram apagados. Artefatos de build/testes são gerados/ignorados. Use git status --short --branch e git diff --stat para detalhes posteriores ao snapshot.
