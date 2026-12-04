> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# DSW Workshop — Phase 02

O Workshop adiciona desenvolvimento de código-fonte à fundação existente. Não substitui o Theme Engine, Theme Studio, Home, banners ou o futuro Firmware Manager. A página Firmwares permanece destinada à distribuição de firmware compilado, ainda sem gravação funcional.

## Fluxo

React → métodos nomeados do preload → schemas Zod e validação do remetente no main → serviços de workspace/toolchain/build/serial. O renderer continua sem Node, filesystem, shell ou IPC genérico.

| Local | Responsabilidade |
|---|---|
| src/shared/workshop.ts | Contratos serializáveis, schemas estritos e limites de entrada |
| src/main/workshop/workspace.ts | Pasta aprovada por diálogo, árvore de arquivos, leitura, gravação atômica, hash de conflito, confiança |
| src/main/workshop/process-runner.ts | spawn sem shell, stdout/stderr, limites, timeout e cancelamento da árvore de processos |
| src/main/workshop/toolchains.ts | Detecção, versão/hash do Arduino CLI, configuração isolada, índices, cores, placas e bibliotecas |
| src/main/workshop/build-manager.ts | ArduinoBuildAdapter, BuildManager, artefatos, diagnósticos e memória real |
| src/main/workshop/hardware.ts | Providers independentes de serial, HID e USB DFU |
| src/main/workshop/serial.ts | Posse de portas, conexão manual, RX/TX e log limitado |
| src/main/workshop/controller.ts | Casos de uso, confirmações nativas, exportação e serialização de operações |
| src/main/workshop/ipc.ts | Fronteira IPC específica do Workshop, validada em cada chamada |
| src/renderer/workshop | Estado de sessão, Monaco, explorer, feedback e CSS semântico |

## Editor

Monaco Editor 0.58.0 com @monaco-editor/react 4.7.0. A integração usa pacotes locais, sem loader CDN. Workers são configurados localmente, com suporte blob na CSP para execução em file://. Busca/substituição, clipboard, comentários e contexto vêm do próprio Monaco. Ctrl+S salva, Ctrl+Shift+S salva todos e Ctrl+N abre criação de arquivo. Ctrl+F e Ctrl+H são ações reais do Monaco.

Linguagens: C/C++ e Arduino usam a gramática C++; JSON usa o serviço real de validação do Monaco, com busca remota de schemas desativada; Markdown, YAML e INI possuem gramáticas locais. Make/CMake usam destaque lexical shell nesta fundação, sem validação semântica. Autocomplete baseado em palavras, sugestões automáticas e parameter hints ficam desabilitados: não há clangd, LSP C/C++ ou IntelliSense anunciado.

O tema é derivado dos tokens oficiais/personalizados existentes. Modelos e abas mantêm rascunhos na sessão, inclusive ao navegar para outra página. Fechar uma aba alterada exige descartar explicitamente; fechar a janela ou trocar de projeto também protege alterações não salvas. Arquivos modificados externamente geram conflito de hash ao salvar. Reabra o arquivo após resolver/guardar o rascunho.

## Modos

- **Arduino Mode:** sketch Blink local, edição, placa/FQBN, Release/Debug, build, erros, memória e exportação. Exige core instalado e confiança de sessão.
- **Project Mode:** detecta platformio.ini, CMakeLists.txt e Makefile sem migrar arquivos. Editor disponível; builds bloqueados até existir adaptador validado.
- **Flash Mode:** escolhe BIN/HEX/ELF/UF2, apresenta tamanho e SHA-256. Não interpreta o arquivo como comando e não grava dispositivos.

Placa alvo, dispositivo conectado e método de gravação são entidades separadas. Selecionar um FQBN não identifica uma porta nem autoriza upload.

## Estado e armazenamento

Preferências visuais permanecem no localStorage existente. O Workshop mantém a pasta aberta, rascunhos, confiança, resultados e conexão serial na sessão; não restaura confiança automaticamente após reiniciar. O diretório `<userData>/workshop` contém configuração do CLI, instalação de cores/bibliotecas isolada, caminho configurado da ferramenta, builds e logs. O CLI externo do usuário não é removido nem substituído.

Builds ficam em `builds/<UUID>`, separados dos projetos. Exportação cria uma subpasta nova `dsw-build-<UUID>` no destino escolhido, com artefatos, build.log e result.json. Não há limpeza automática de builds ou logs em disco nesta fase.

## Limites

O empacotamento usa `npmRebuild: false`: SerialPort, node-hid e USB fornecem prebuilds Node-API compatíveis com o Windows x64/Electron validado. Recompilar via node-gyp não é necessário para esses binários e falhou no ambiente atual (caminho com espaços e incompatibilidade da API tar 8 no fluxo de headers). O pacote deve ser validado novamente para outra arquitetura; esta configuração não promete compilar módulos nativos do zero. Não foram instalados Visual Studio Build Tools ou drivers para contornar o problema.

Editor: 2 MiB por arquivo, 100 abas, árvore de 2.000 arquivos/12 níveis. Inspeção para build: até 10.000 diretórios/20 níveis. Captura de cada stream de processo: cauda de até 4 Mi caracteres; log geral de sessão: 2 Mi caracteres; UI: até 600 eventos/1 Mi caracteres. Serial: até 2.000 registros/524.288 caracteres, com exportação do buffer retido. Logs de build maiores que os limites são truncados; não há terminal interativo ou execução livre de comandos.

## Board Manager multi-família

A configuração e tool.json permanecem em `<userData>/workshop/arduino/`; índices, cores e compiladores usam `<userData>/workshop/d/`. Downloads e sketchbook continuam em arduino/. A inicialização migra arduino/data para d por rename quando o destino não existe; não mescla dois diretórios existentes. O caminho mais curto reduz falhas do GCC no Windows ao expandir caminhos de includes. Instalações externas não são tocadas.

URLs adicionais são persistidas em board_manager.additional_urls e preservadas em detect/use/reinício. O main valida a lista e pede confirmação antes de salvá-la. Os pacotes incluem versões reais consultadas com core search --all; core install instala ou troca uma versão com confirmação e sem --no-overwrite; core uninstall remove com confirmação. Scripts de instalação/pré-remoção continuam bloqueados.

`boardDetails` normaliza config_options de board details --fqbn. O renderer compõe o FQBN com opções retornadas, consulta novamente após cada alteração e o build valida essas opções no main. O evento boards-changed invalida a lista após instalação/remoção, inclusive tentativas que falharam parcialmente; o provider atualiza as placas ao terminar a operação atual.

Eventos de log têm channel build ou packages. JSON de consultas permanece interno, limitado a 32 Mi caracteres por stream com erro explícito se truncado. Consoles e exportações são separados; mensagens de download/instalação são as saídas reais do CLI, sem percentuais estimados.
