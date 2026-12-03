# Flash adapters — contratos, sem gravação

FlashRequest separa artifactId, boardFqbn, método e deviceId. FlashAdapter define validação e upload cancelável. A lista `validatedFlashAdapters` está vazia. Não existe canal de upload no IPC nem método de gravação no preload. O botão Upload fica sempre desabilitado.

| Método previsto | Situação |
|---|---|
| AVRDUDE | Não implementado |
| DFU-util | Não implementado |
| ST-Link | Não implementado |
| OpenOCD | Não implementado |
| esptool | Não implementado |

Flash Mode permite escolher arquivo compilado BIN, HEX, ELF ou UF2 de até 64 MiB e inspecionar nome, tamanho e SHA-256. Não valida compatibilidade com uma placa, não identifica endereço de flash, não interpreta o arquivo como script e não envia dados ao dispositivo.

Antes de habilitar qualquer método futuro: identificar explicitamente o dispositivo e a placa; validar formato, tamanho, endereço e compatibilidade; conferir ferramenta e licença; obter confirmação específica; reservar recursos no PortRegistry; recusar portas ocupadas; impedir concorrência com monitores/configuradores; implementar cancelamento e teste em hardware adequado. Nenhum driver pode ser alterado silenciosamente.

**Nenhuma placa foi gravada, nenhum comando de motor foi enviado e nenhum firmware externo foi integrado nesta fase.**
