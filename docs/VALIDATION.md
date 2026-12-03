# Verificação da entrega — Phase 01

Este documento preserva o histórico da Phase 01. A validação atual da v0.2.0 está em [WORKSHOP_VALIDATION.md](WORKSHOP_VALIDATION.md), incluindo serviços nativos, Monaco, compilação real e os novos testes do Workshop.

Data: 3 de dezembro de 2026. Ambiente: Windows x64, Node 26.3.1, npm 11.16.0. Versão do app: 0.1.0.

| Verificação | Resultado |
|---|---|
| `npm run lint` | Passou, sem avisos |
| `npm run typecheck` | Passou |
| `npm test` | 16 testes passaram |
| `npm run build` | Main, preload e renderer compilados |
| `npm run test:e2e` | 2 cenários passaram no Electron real |
| `npm run package` | Passou: `release/DSW Hub 0.1.0.exe` (Windows x64 portátil) |
| `npm audit` | 0 vulnerabilidades; relatório em npm-audit.json |
| Smoke da aplicação empacotada | Passou: app.isPackaged=true, versão 0.1.0, Home e Theme Studio |

## Cobertura executada

### Correção da inicialização após npm ci

Foi identificada uma lacuna da validação inicial: os testes E2E carregavam o módulo Electron, acionando seu download sob demanda, mas o electron-vite resolve o executável diretamente por path.txt. Após npm ci, esse arquivo não existia e npm run dev falhava com "Electron uninstall".

Adicionados setup:electron, postinstall e hooks de preparação para dev, start e E2E. A instalação limpa npm ci foi repetida com sucesso, o binário foi preparado pelo postinstall e npm run dev iniciou o Electron. O processo de desenvolvimento usado na verificação foi encerrado depois do teste. No ambiente do agente, a variável ELECTRON_RUN_AS_NODE foi removida somente do processo de verificação para executar o Electron em modo desktop.

Os avisos de pacotes transitivos obsoletos e do script electron-winstaller permaneceram; npm ci informou zero vulnerabilidades. Nenhum script de dependência adicional foi aprovado e nenhuma dependência foi alterada.

Os testes unitários verificam os seis temas oficiais, exportação/reimportação, cores inválidas, campos desconhecidos, tentativas de injeção, ausência de tokens, metadata inválida, versões não suportadas, JSON malformado, limite de bytes, cálculo de contraste, todas as combinações oficiais verificadas, round-trip de preferências e recuperação de armazenamento corrompido/indisponível.

O cenário E2E abre um processo Electron com perfil temporário exclusivo e verifica:

- contextIsolation, sandbox e ausência de Node/IPC genérico no renderer;
- três projetos demonstrativos e navegação manual dos quatro banners;
- seis temas aplicáveis pelo Theme Studio;
- duplicação, alteração de destaque com prévia, salvar/aplicar, cancelar, renomear;
- exportação de arquivo `.dswtheme` real pelo mecanismo de download do Electron;
- rejeição de propriedade arbitrária e de arquivo acima de 32 KiB;
- importação válida com novo id e salvamento;
- exclusão com confirmação e retorno a Akai quando necessário;
- persistência de tema personalizado, sidebar, modo de banner e animações após encerrar e iniciar outro processo;
- bloqueio de rotação automática com prefers-reduced-motion;
- rotas de módulos futuros, comunidade, catálogo, detalhe e endereço inexistente;
- ausência de erros JavaScript capturados durante o fluxo.

A Home foi capturada e verificada em 1280×720, 1440×900, 1920×1080 e 2560×1440. O Theme Studio com editor aberto foi verificado em 1280×720, 1440×900 e 2560×1440. Nenhum overflow horizontal foi encontrado na versão final. A largura útil das capturas pode ser 15px menor que o viewport devido à barra vertical de rolagem nativa.

## Revisão visual

Capturas em `artifacts/`: home-1280.png, home-1440.png, home-1920.png, home-2560.png, theme-studio.png e packaged-theme-studio.png. Revisadas visualmente a Home e a composição completa do editor. Foram corrigidos caracteres corrompidos na sidebar e overflow provocado pelo campo oculto de importação. O editor agora entra na área visível ao abrir um rascunho.

## Limitações de validação

Não foi feita auditoria completa de acessibilidade com leitor de tela nem teste em macOS/Linux. O segundo cenário E2E verificou os modos fixo e minimalista, a estabilidade do banner aleatório na sessão e o avanço automático em intervalos de 5 segundos. A distribuição aleatória não tem teste estatístico. A aplicação usa a barra de janela nativa e o ícone padrão Electron; identidade gráfica de ícone/instalador pode ser desenvolvida em outra fase. O executável não possui assinatura digital. Não há canais oficiais publicados, catálogo remoto ou qualquer comunicação de hardware nesta fase.

Os overrides tar/minimatch passaram pelo build e empacotamento deste ambiente. Reavaliar a compatibilidade em futuras atualizações. A consulta de segurança representa o registro npm na data da execução.

A limpeza da pasta `.research` e de scripts auxiliares foi bloqueada pela revisão automática. Esses arquivos estão ignorados no Git e fora da configuração de empacotamento; as avaliações e avisos de licença necessários foram preservados na documentação.
