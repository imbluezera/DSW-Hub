# Validação — Community Foundation 0.3.0

Data de referência: 4 de dezembro de 2026. Windows x64. Resultados finais também em PROJECT_STATUS.md.

## Evidência automatizada

- tests/themes.test.ts: temas oficiais, schema/importação/contraste e preferências preservados.
- tests/communication.test.ts: processo real stdout/stderr/cancelamento e serviço serial com @serialport/binding-mock explícito; UTF-8, envio manual, exclusividade e remoção/reconciliação. Não abre COM física.
- tests/hardware.test.ts: providers injetados, normalização, correlação, filtragem de teclado/mouse, coalescência, conexão/desconexão, erro distinto de ausência, monitor e privacidade. Amostras Gamepad são simuladas e não chamam haptics.
- tests/projects.test.ts: catálogo planejado, schema estrito, referências/combinações/memória, arquivo de teste/hash e detalhe condicional/escape de texto. TEST ONLY não é firmware distribuído.
- tests/app.e2e.ts e banners.e2e.ts: Electron real, isolamento, seis temas, Theme Studio/importação/exportação/persistência e banners/layouts.
- tests/community.e2e.ts: nova navegação, ausência de IDE/API de build/upload, catálogo/instalação bloqueada, enumeração nativa passiva, seleção serial compartilhada e cancelamento do aviso antes de abrir COM. Outro cenário injeta Gamepad API simulada com rótulo explícito e verifica valores/desconexão/zero haptics.

## Hardware observado

Na execução nativa passiva foi observada **1 interface de controle HID, 1 porta serial e 0 interfaces DFU**, com fontes serial/hid/usb saudáveis. A interface de jogos se declara **vJoy - Virtual Joystick**, já existente no sistema. Ela é virtual, não demonstra leitura do volante EMC FFB V2 e não foi criada pelo Hub. São contagens de interfaces do sistema, não identificação garantida de aparelhos físicos ou firmware. Nenhuma porta foi aberta e nenhum programador/DFU foi gravado.

O leitor Gamepad físico do EMC FFB V2 não foi exercitado com movimento/botões reais pelo agente. A variação automatizada de entradas é uma simulação identificada. Não declarar compatibilidade desse volante como validada apenas porque uma interface HID foi enumerada.

## Não executado / pendente

Gravação, compatibilidade de gravadores, drivers, motores/FFB, protocolos de firmware, calibração, serial físico, hotplug físico sob carga, positivo DFU/programador, outros sistemas/arquiteturas e auditoria assistiva completa. Não foi gerado novo portável assinado nem validada atualização de binários antigos.

As compilações Blink AVR/STM32 pertencem ao arquivo IDE. Resultado anterior do agente: Flash 9.828, SRAM 876 bytes no STM32; o usuário relatou uma compilação própria com Flash 9.824 e SRAM 876. São execuções/configurações distintas, não resultados produzidos pela versão principal atual. Nenhuma compilação foi inventada para manter um requisito antigo após a mudança de direção.

Use perfis temporários para testes e não apague projetos, firmware, toolchains ou preferências pessoais. Capturas e relatórios de teste ficam em pastas ignoradas e podem conter caminhos locais; não são compartilhados automaticamente.

## Verificações finais

| Comando/atividade | Resultado real |
|---|---|
| npm run lint | Aprovado, 63 arquivos, sem avisos/correções |
| npm run typecheck | Aprovado |
| npm test | 32 aprovados, quatro arquivos de teste |
| npm run build | Main/preload/renderer aprovados; sem Monaco/workers da IDE |
| npm run test:e2e | Quatro cenários aprovados, Electron real |
| npm audit --json | Zero vulnerabilidades na consulta de 4/12/2026 |
| Revisão visual | Device Center e Firmware Manager inspecionados; ajustes de breadcrumb/checkbox aplicados |
| package | Não executado nesta evolução |

Resoluções desktop 1280/1440/2560 verificadas sem overflow, além das verificações existentes da Home/Studio. CSS usa os mesmos tokens; arquivos de temas oficiais, banners e preferências foram preservados. Oito entradas de pacote ligadas ao Monaco foram removidas do lockfile, sem adicionar biblioteca de controlador.
