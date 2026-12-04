# Configuradores de dispositivo

`src/shared/configurators.ts` define IDs, projetos e capacidades: axes/buttons/parameters/profiles/calibration/backup/diagnostics. `validatedConfigurators` está vazio. Nenhum configurador de firmware específico é funcional nesta entrega.

Um manifesto pode referenciar um ID, mas isso não injeta código nem registra protocolo. A página de detalhes só considera registros locais implementados. Uma futura integração deve declarar reconhecimento confiável, transporte, permissões, versão do protocolo e capacidades realmente testadas. Não identifique firmware pelo MCU, VID/PID isolado ou nome do projeto.

Previstos: Arduino FFB Wheel, OpenFFBoard, Odrive-Wheel, FreeJoy, DSW Wheel Firmware e projetos ESP32/Arduino. São propostas, não suporte declarado. EMC FFB V2 também não possui configurador.

Componentes de leitura reutilizáveis: AxisReadout e ButtonReadouts no testador, Feedback, DeviceSelector e primitivas Button/Input/Dialog. Parâmetros editáveis, perfis, calibração e backup devem ser adicionados quando houver protocolo real; não há sliders ou botões que simulem essas operações.

Configuradores futuros devem compartilhar HardwareDiscovery/PortRegistry, recusar recursos ocupados e exigir ações explícitas para escrita. Force Feedback e comandos de motor permanecem fora desta entrega.
