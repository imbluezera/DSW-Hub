# DSW // HUB

**BUILD YOUR OWN. DRIVE YOUR WAY.**

Aplicativo desktop gratuito e open source para a comunidade DIY Steering Wheel. Phase 02 / v0.2.0: fundação visual preservada e DSW Workshop para desenvolvimento embarcado. Interface em português, Windows como alvo inicial. Editor, temas e builds funcionam offline após instalar as dependências e cores necessários; atualizar índices e instalar ferramentas/bibliotecas requer rede.

## Executar

Requer Node.js 22.16+ (ou Node 24/26 LTS/compatível) e npm. Ambiente validado: Node 26.3.1, npm 11.16.0, Windows x64.

```powershell
npm ci
npm run dev
```

O `postinstall` prepara o binário do Electron explicitamente, pois a versão utilizada faz download sob demanda e o electron-vite precisa dele antes de iniciar. `dev`, `start` e os testes E2E repetem essa preparação de forma idempotente: se o binário já está instalado, não há novo download.

Se a instalação foi executada com scripts desativados, prepare o Electron manualmente antes de iniciar:

```powershell
npm run setup:electron
npm run dev
```

Os avisos de pacotes transitivos obsoletos e de script pendente do `electron-winstaller` são separados desse preparo. O script do Squirrel/Windows Installer não é necessário para iniciar o aplicativo nem para o alvo portátil configurado; não é preciso liberar todos os scripts de dependências.

SerialPort, node-hid e USB usam módulos nativos com prebuilds. No Windows x64 validado, funcionaram sem liberar scripts adicionais de dependências nem alterar drivers. O empacotador usa os prebuilds Node-API (`npmRebuild: false`). Outras arquiteturas exigem prebuilds compatíveis e nova validação; compilação nativa a partir de código-fonte não foi configurada nesta entrega. Falhas de descoberta são apresentadas no aplicativo.

Build e execução da versão compilada:

```powershell
npm run build
npm start
```

Gerar executável portátil Windows (sem certificado de assinatura):

```powershell
npm run package
```

O executável é gerado em `release/`. A primeira instalação/compilação pode baixar Electron e ferramentas de empacotamento; o aplicativo não usa serviços externos em execução. A aplicação usa a barra de janela nativa do Windows.

## Incluído

- Sidebar recolhível, breadcrumb e rotas internas; versão derivada de package.json.
- Home editorial DSW Underground, arte SVG original local e três projetos explicitamente demonstrativos.
- Quatro banners definidos em dados; seleção manual, fixo, aleatório por sessão, rotação e minimalista. Movimento reduzido respeitado; rotação pausa ao passar o mouse, focar ou ocultar a janela.
- Seis temas oficiais imutáveis: Akai (padrão), Midnight, Touge, Amber, Panda (claro), Aozora.
- Theme Studio: criar, duplicar, editar, renomear, excluir com confirmação, prévia local, salvar/aplicar, cancelar, restaurar Akai, importar e exportar `.dswtheme`.
- Tokens semânticos, validação Zod estrita, limite de importação de 32 KiB, alertas de contraste WCAG.
- Persistência local de tema ativo, temas personalizados, banners, animações e sidebar, usando localStorage no perfil Chromium/Electron. Sem banco remoto.
- Fontes locais Barlow Condensed, Inter, IBM Plex Mono e Noto Sans JP, com licenças preservadas em `licenses/packages/`.

## DSW Workshop

- **Workshop:** Monaco local com C/C++, Arduino, JSON, Markdown e configurações; explorer, abas, rascunhos, Ctrl+S, busca/substituição e integração aos temas existentes.
- **Board Manager:** detectar/configurar Arduino CLI, gerenciar URLs adicionais (sugestões STM32duino e ESP32), atualizar índices, filtrar pacotes instalados/disponíveis, pesquisar e selecionar versões, instalar/atualizar/remover cores com confirmação. Downloads e consultas têm console separado da compilação.
- **Opções de placas:** seletores gerados por `board details` do CLI, incluindo modelo, USB e método de gravação quando fornecidos pelo core. FQBN somente leitura, composto com valores reais; nenhuma gravação é executada.
- **Build:** Workspace Trust obrigatório; ArduinoBuildAdapter executa compilação real, captura stdout/stderr, erros, memória quando fornecida e artefatos; cancelamento e exportação funcionais.
- **Serial Monitor:** descoberta real de portas, conexão manual confirmada, baud rate, RX/TX, timestamp, LF/CR/CRLF, pausa de exibição, limpeza e exportação de logs, com posse exclusiva da porta.
- Descoberta passiva HID e USB DFU é separada de COM, sem driver ou gravação automática.
- Project Mode preserva arquivos PlatformIO/CMake/Make, mas seus builds ainda não estão implementados. Flash Mode inspeciona arquivos compilados; Upload permanece desabilitado.

### Validar pelo aplicativo

1. Abra Board Manager e detecte ou selecione uma instalação oficial do [Arduino CLI](https://github.com/arduino/arduino-cli/releases). O executável do CLI não está incluído no Hub.
2. Em Fontes adicionais, adicione a sugestão STM32duino ou ESP32 se desejar essa família; revise e salve. URLs personalizadas exigem confirmação. Atualize os índices e pesquise o pacote. Selecione uma versão do índice e confirme a instalação no ambiente isolado do Hub; isso não altera drivers.
3. Abra Workshop e crie um sketch Blink ou abra `fixtures/Blink`.
4. Selecione uma placa instalada e suas opções reais. Para STM32F401CCU6: Generic STM32F4 series → Board part number → BlackPill F401CC. USB e Upload method são opções do core, sem habilitar gravação. Revise os arquivos e use Revisar e confiar para autorizar builds nesta sessão.
5. Use Build e depois Exportar artefatos. Nenhuma placa precisa estar conectada; nenhum upload é executado.
6. Para serial, detecte portas e confirme manualmente a abertura somente de um dispositivo conhecido. RX/TX com hardware físico não foi validado nesta entrega; o teste automatizado usa binding-mock explicitamente identificado.

Detalhes, ferramentas preparadas e comandos reproduzíveis: [WORKSHOP_VALIDATION.md](docs/WORKSHOP_VALIDATION.md).

## Verificação

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm audit
```

Os testes E2E abrem o Electron real com perfil temporário separado, exportam um arquivo real e reabrem o processo para verificar persistência. Não exigem instalar navegador adicional. Execute o build antes do E2E. Capturas de QA são geradas em `artifacts/`.

O teste real de compilação é opt-in: `npm run test:arduino`. Ele exige CLI e core AVR previamente preparados e não baixa ferramentas automaticamente. Consulte as variáveis de ambiente e o procedimento em WORKSHOP_VALIDATION.md. O E2E de build usa a mesma preparação e é explicitamente ignorado quando ela não está configurada.

## Limites desta fase

Não há gravação de firmware, controle de motores, configurador de hardware, autenticação ou catálogo remoto. Firmwares permanece separada do Workshop e informa seu estado de desenvolvimento. O código está em [github.com/imbluezera/DSW-Hub](https://github.com/imbluezera/DSW-Hub). O canal oficial Discord ainda aguarda endereço. Projetos demonstrativos não são instruções de montagem. A arte local é uma ilustração vetorial original sem marcas automotivas. Integrações de firmware externo não foram desenvolvidas nesta fase.

Temas personalizados são avisados sobre contraste, não bloqueados por escolhas artísticas. Os destaques oficiais seguem as cores do briefing, com texto de botão escolhido para manter contraste legível. Estados de segurança têm texto legível e símbolos, além de cor. Preferências pertencem ao perfil deste aplicativo; mover a instalação para outro computador não migra preferências automaticamente. Exporte temas para compartilhá-los.

## Documentação

- [Arquitetura](ARCHITECTURE.md)
- [Design system](DESIGN_SYSTEM.md)
- [Formato de temas](THEME_FORMAT.md)
- [Instruções para colaboradores e agentes](AGENTS.md)
- [Créditos e licenças](THIRD_PARTY_NOTICES.md)
- [Decisões da fundação técnica](docs/BASELINE_REVIEW.md)
- [Verificação da entrega](docs/VALIDATION.md)
- [Arquitetura do Workshop](docs/WORKSHOP_ARCHITECTURE.md)
- [Build adapters](docs/BUILD_ADAPTERS.md)
- [Toolchain Manager](docs/TOOLCHAIN_MANAGER.md)
- [Flash adapters](docs/FLASH_ADAPTERS.md)
- [Workspace Trust e segurança](docs/WORKSPACE_SECURITY.md)
- [Roadmap embarcado](docs/EMBEDDED_DEVELOPMENT_ROADMAP.md)
- [Validação da Phase 02](docs/WORKSHOP_VALIDATION.md)
- [Board Manager e compilação STM32 real](docs/BOARD_MANAGER_VALIDATION.md)

Licença MIT. Não são necessárias contas, assinaturas ou dependências pagas.
