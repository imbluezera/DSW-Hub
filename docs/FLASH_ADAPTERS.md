# Flash adapters — contratos, sem implementação física

Estado 0.3.0: `src/main/firmware/flash.ts` preserva FlashRequest/FlashAdapter e adiciona contratos de identidade da ferramenta/progresso. FQBN foi retirado: requisições futuras usam projectId, boardId, artifactId, método e deviceId. `validatedFlashAdapters` permanece vazio e o preload/IPC não possui upload.

Métodos previstos: AVRDUDE (AVR/serial), DFU-util (USB DFU), esptool (ESP32/serial) e OpenOCD (programadores/SWD). Não são comandos executáveis de manifestos. Cada integração deverá mapear metadata validada a argumentos internos fixos, com spawn sem shell pelo ProcessRunner preservado em src/main/services/process-runner.ts.

Antes de registrar um adaptador:

1. Escolher projeto/placa/método e procedimento real de bancada, com autorização específica.
2. Validar ferramenta oficial, versão/hash/fonte/licença; instalar só em ambiente gerenciado e com consentimento. Nenhum instalador foi implementado nesta entrega.
3. Interpretar formato/endereços/segmentos da imagem, regiões reais da placa e compatibilidade de hardware. SHA-256 correto não prova compatibilidade.
4. Resolver o deviceId pelo HardwareDiscovery atual; nunca presumir COM para DFU/SWD, firmware por MCU ou port ID por texto livre.
5. Reservar recursos com PortRegistry, recusar porta ocupada e obter confirmação final mostrando placa, arquivo e operações.
6. Emitir logs/progresso reais, suportar cancelamento/timeout, verificar gravação e documentar recuperação.

Não alterar drivers, proteções de leitura, firmware ou motores automaticamente. Não haverá gravação do volante STM32F401CCU6 nesta etapa. Os arquivos compilados da IDE anterior permanecem onde estavam; não são artefatos distribuídos pelo novo catálogo.
