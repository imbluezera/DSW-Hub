> Histórico da IDE arquivada. Não descreve a versão principal 0.3.0. Consulte README.md, PROJECT_STATUS.md e o tag archive/workshop-ide-2026-12-04.

# Toolchain e Board Manager

## Executável externo

O Hub detecta Arduino CLI em PATH absoluto, configuração salva e local habitual do Windows, ou permite seleção manual confirmada. Consulta versão real e SHA-256; reconfere o hash antes de executar. O hash detecta troca local, não autentica o fornecedor. O CLI não é embutido nem removido pelo aplicativo. Instalar/remover o próprio CLI, gerenciar várias versões paralelas e atualizar automaticamente continuam futuros.

## Armazenamento isolado

- `<userData>/workshop/arduino/arduino-cli.yaml`: configuração JSON compatível com YAML, controlada pelo Hub.
- `arduino/tool.json`: caminho escolhido da ferramenta.
- `<userData>/workshop/d/`: índices, cores e compiladores.
- `arduino/downloads/` e `arduino/sketchbook/`: cache e bibliotecas.

O diretório de pacotes foi encurtado porque GCC no Windows pode ignorar includes com caminhos expandidos acima do limite legado. Ao inicializar, uma instalação anterior em arduino/data é movida para workshop/d quando este ainda não existe. Se ambas existem e a origem contém dados, o Hub interrompe a migração com erro; não mescla nem apaga pacotes. Configuração de URLs inválida não é silenciosamente sobrescrita. Caminhos excessivamente longos ainda podem exigir um perfil mais curto.

## Additional Board Manager URLs

A UI permite adicionar, editar e remover até 20 URLs únicas, HTTPS, sem credenciais ou fragmento. Sugestões oficiais, ativadas somente pelo usuário:

- STM32duino: https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json
- ESP32: https://espressif.github.io/arduino-esp32/package_esp32_index.json

Salvar a lista exige confirmação nativa, inclusive para uma URL personalizada. Persiste em board_manager.additional_urls, sem ser apagada por detect/use/reinício. Salvar não instala pacotes; use Atualizar índices para atualizar core/lib e as fontes configuradas. Remover uma URL não desinstala cores já instalados e não garante remoção imediata do cache de índices do CLI. Nenhuma URL é carregada como script pelo renderer.

## Pacotes e versões

Core list identifica instalações; core search --all consulta releases reais dos índices. A UI distingue todos, instalados e disponíveis para instalar, permite pesquisar e escolher versões. Instalar, atualizar/trocar versão e remover exigem confirmação. Core install usa versão explícita e --skip-post-install --skip-pre-uninstall. A antiga flag --no-overwrite foi removida porque impede substituir plataformas instaladas. Core uninstall também ignora esses scripts. Nenhum driver é instalado e nenhuma placa é gravada.

O evento boards-changed atualiza as placas do Workshop ao final da operação. Caso instalação/remoção falhe parcialmente, também solicita atualização. Bibliotecas mantêm pesquisa/listagem/instalação com versão e confirmação; remoção de bibliotecas não foi implementada.

Consultas JSON não imprimem respostas no console. O executor retém até 32 Mi caracteres por stream para consultas e rejeita truncamento explicitamente; demais processos retêm caudas limitadas. Operações de pacote transmitem stdout/stderr reais ao console de pacotes, incluindo o progresso que o CLI emitir. Não há barra com percentuais estimados. Compilação e exportações de log têm canais separados.

## Opções das placas

Board listall lista somente placas dos cores instalados; `{}` sem cores resulta em lista vazia, não dados inventados. O Workshop explica esse estado e oferece Abrir Board Manager.

Board details --fqbn fornece config_options, labels, valores e seleção. O renderer cria seletores a partir desses metadados, atualiza a consulta após mudanças e mostra FQBN somente leitura. O main valida cada chave/valor antes do build. Modelo, USB e Upload method são configurações do core; não habilitam upload. Não há FQBN fixo de produção para STM32 ou ESP32.

## Limites de confiança e licenças

Configurar uma fonte não autentica seu conteúdo. Cores, compiladores e hooks de build podem executar código com permissões do usuário; Workspace Trust e confirmação de instalação continuam obrigatórios. Não existe sandbox de compiladores. Execução usa arrays e shell=false; remove ARDUINO_* e NODE_OPTIONS herdados.

Arduino CLI é GPL-3.0, executado externamente. Cores, bibliotecas e compiladores preservam suas próprias licenças; não são relicenciados pela licença MIT do Hub e não entram na distribuição. Antes de redistribuir qualquer firmware/toolchain, confira os componentes exatos, seus avisos e obrigações de fonte correspondente.

## Validação

Resultado real STM32 e procedimento reproduzível: [BOARD_MANAGER_VALIDATION.md](BOARD_MANAGER_VALIDATION.md). Histórico AVR: [WORKSHOP_VALIDATION.md](WORKSHOP_VALIDATION.md). ESP32 possui fonte sugerida e aparece nos índices; instalação/compilação ESP32 não foi validada nesta tarefa.
