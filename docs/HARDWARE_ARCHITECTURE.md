# Hardware Manager compartilhado

## Serviços

O antigo hardware.ts foi movido/ampliado em `src/main/hardware/hardware.ts`; não foi criado um segundo enumerador. HardwareDiscovery é composto por SerialPort.list, HidDiscoveryProvider e DfuDiscoveryProvider (USB/DFU e descritor de programador). `HubController` inicia uma instância por janela, publica eventos hardware e encerra o monitor ao fechar.

Refresh manual e polling compartilham a mesma Promise. Intervalo mínimo de 2,5 s após cada scan; cada provider tem timeout de 3 s. Uma chamada nativa ainda pendente é reutilizada, evitando novas chamadas sobrepostas quando o timeout expira. Não é hotplug instantâneo nem depende de instalar um serviço/driver.

Snapshot: revision, monitoring, observedAt, estado serial/hid/usb, interfaces e warnings. Normalização cria IDs opacos de sessão com salt, preserva Usage Page/Usage/interface e descritores reais, registra desaparecimento/reaparecimento e retém observações antigas quando a fonte falha. Falha não equivale a remoção. O buffer mantém até 512 interfaces/observações; não é inventário permanente.

## Categorias e correlação

- Jogos: Generic Desktop Usage Page 1, Usage 4 (joystick), 5 (gamepad), 8 (multi-axis). Teclados/mouses não entram nessa contagem. Outros usos podem continuar em Outras interfaces.
- Serial: caminhos realmente enumerados, com fabricante/VID/PID/série/PNP disponíveis.
- DFU: interfaces USB classe 0xfe/subclasse 1, sem abrir/claim/controlTransfer. Alt settings do mesmo número são deduplicados.
- Programador: identificação declarativa somente quando VID ST 0x0483, fabricante STMicroelectronics e nome ST-LINK são encontrados juntos. Não significa adaptador/firmware de gravação homologado; não há identificação de outros programadores por MCU.
- Outras: demais interfaces HID relevantes ao diagnóstico; sem leitura ativa de seus reports.

Interfaces são correlacionadas por VID/PID+série não vazia/não zerada, ou mesmo endereço USB. VID/PID isolado não agrupa aparelhos. Descritores não autenticam identidade; séries clonadas/reutilizadas e endereços mutáveis limitam a correlação. A UI apresenta interfaces correlacionadas, não uma contagem física garantida. Slots da Gamepad API não são associados por adivinhação a essas interfaces.

## Sessões e isolamento

SerialMonitorService e PortRegistry foram preservados em `serial.ts`. Abertura manual confirmada, validação contra descoberta atual e lock do driver. Falha ao adquirir não libera a reserva de outro monitor. Mudança de seleção não abre porta. Remoção detectada em uma fonte serial saudável reconcilia/fecha a sessão; erros do driver/close liberam a reserva.

HardwareProvider em React mantém snapshot e seleções por categoria entre páginas. Nenhuma seleção/conexão é restaurada automaticamente de preferências no reinício. Firmware Manager e Serial Monitor usam o mesmo DeviceSelector. Compilação não existe mais na versão principal; a detecção não inicializa Arduino CLI.

Diagnóstico oculta paths HID/USB, IDs, série, PNP e detalhes potencialmente sensíveis dos erros por padrão. Porta COM e VID/PID são informações funcionais visíveis. Inclusão de identificadores exige checkbox explícito; cópia usa IPC específico, sem clipboard genérico.
