# Arquitetura

## Processos

O ciclo de instalação executa `setup:electron` no postinstall do projeto. Esse comando chama o instalador oficial do pacote Electron, que valida a instalação existente e baixa/extrai o binário somente quando necessário. Os hooks predev, prestart e pretest:e2e também executam esse preparo idempotente. Isso garante que o arquivo path.txt exista antes de o electron-vite resolver o executável, inclusive após uma instalação limpa com npm ci. Não é necessário aprovar scripts de dependências não relacionados ao alvo portátil.

`src/main/index.ts` cria a janela Electron e controla seu ciclo de vida. Janela 1440×960, mínimo 1000×680. contextIsolation=true, nodeIntegration=false, sandbox=true, webSecurity=true. Solicitações de permissão são negadas. Navegação externa, novas janelas e webviews são bloqueados.

`src/preload/index.ts` expõe somente operações nomeadas do Workshop e uma assinatura de eventos controlada, compilado em CommonJS para compatibilidade com sandbox. A Phase 02 introduz IPC validado, com schemas estritos, checagem de WebContents e frame principal. Não há API genérica de execução, filesystem ou ipcRenderer disponível ao renderer.

`src/renderer/` contém React e HashRouter, compatível com carregamento file:// no build e com HMR no desenvolvimento. O renderer não usa APIs Node. A versão vem de package.json por define de build. CSP permite recursos e workers locais/blob; exceções de estilo inline são necessárias para tokens, Monaco e seletores de cores; WebSocket local é permitido para HMR. Downloads explícitos de índices/cores/bibliotecas são delegados ao Arduino CLI no main, não ao renderer.

## Organização do renderer

| Pasta | Responsabilidade |
|---|---|
| components/ui | Primitivas locais: Button, Input, Dialog; Radix administra foco e teclado dos diálogos |
| components | Arte original e componentes reutilizáveis do catálogo |
| layouts | Sidebar, topbar, footer, agrupamento de navegação |
| pages | Home, módulos, configurações, Theme Studio |
| themes | Schema estrito, temas oficiais, contraste e provider |
| banners | Dados editoriais e controlador do carrossel |
| data | Projetos demonstrativos |
| storage | Schema de preferências, leitura, recuperação e escrita |

## Theme engine

ThemeProvider é a fonte de preferências. O tema ativo é resolvido entre seis oficiais e até 100 temas personalizados; ids ausentes retornam a Akai. Custom properties são aplicadas em documentElement. O editor mantém um rascunho próprio, com CSS properties restritas a uma prévia. Salvar valida novamente, atualiza a coleção e aplica o tema. Cancelar descarta o rascunho. O tema oficial nunca é mutado; duplicação gera um UUID. Importações também ganham id local próprio para evitar colisões.

`themeStyle` transforma somente tokens reconhecidos em propriedades CSS; arquivos importados nunca fornecem nomes livres ou código. Exportações passam pelo mesmo schema. O formato inclui metadata e versionamento. Uma interface `ThemeCatalogue` define uma futura fronteira assíncrona de dados não confiáveis; não há implementação de rede.

## Persistência e arquivos

`dsw-hub.preferences.v1` em localStorage guarda tema ativo, coleção personalizada, sidebar, animações e configuração de banner. O Electron mantém esse armazenamento no diretório userData padrão (`app.getPath('userData')`). Não há dados de hardware. JSON corrompido retorna aos padrões com aviso; erros de quota/escrita também são apresentados.

Importação usa File API, valida extensão, bytes UTF-8 e schema Zod strict. Exportação usa Blob local e download nativo do Chromium/Electron com `.dswtheme`; o usuário escolhe o destino no diálogo de salvar. Não há acesso irrestrito ao sistema de arquivos.

## Organização e escopo

A organização separa main, preload e renderer, com pipeline electron-vite e navegação agrupada por área do DSW Hub. Button, Input e Dialog formam as primitivas locais de interface. Não há módulos de autenticação, administração ou serviços de nuvem. As atribuições de código de terceiros ficam em THIRD_PARTY_NOTICES.md e licenses/.

## Testes

Vitest valida a fronteira de dados, contraste, armazenamento, filesystem do Workshop, confiança, processos e exclusividade serial. O teste serial usa binding-mock explicitamente identificado; ele não comprova comunicação com uma placa física. Playwright controla o Electron real com perfil temporário, verifica isolamento, rotas, temas, rascunhos, importação hostil, exportação real, persistência entre processos e layout. Uma integração opt-in compila Blink com ferramentas reais sem hardware. O empacotador Electron Builder gera Windows portable; assinatura digital não é configurada.

## DSW Workshop

Consulte [WORKSHOP_ARCHITECTURE.md](docs/WORKSHOP_ARCHITECTURE.md), [BUILD_ADAPTERS.md](docs/BUILD_ADAPTERS.md), [TOOLCHAIN_MANAGER.md](docs/TOOLCHAIN_MANAGER.md), [FLASH_ADAPTERS.md](docs/FLASH_ADAPTERS.md), [WORKSPACE_SECURITY.md](docs/WORKSPACE_SECURITY.md) e [roadmap](docs/EMBEDDED_DEVELOPMENT_ROADMAP.md). Os serviços ficam em src/main/workshop, contratos em src/shared/workshop.ts e a UI em src/renderer/workshop. A fundação visual da Phase 01 foi preservada.

## Board Manager multi-família

URLs adicionais, versões dos pacotes e opções de placa reais são contratos tipados do Workshop. Configuração em workshop/arduino, dados dos pacotes em workshop/d (migração sem mesclar), logs build/packages separados. Consulte docs/TOOLCHAIN_MANAGER.md e docs/BOARD_MANAGER_VALIDATION.md. Nenhuma API de upload foi adicionada.
