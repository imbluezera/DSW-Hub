# Configuradores de dispositivo

Atualização 14/12/2026: o Device Center implementa o configurador [Wheel Standard 0.4.0-exp2](WHEEL_STANDARD_INTEGRATION.md), com identificação CDC, parâmetros voláteis, perfis locais e HID somente leitura. Não depende de manifesto nem publica firmware. Leitura física USB foi validada; ajustes e perfis foram exercitados por testes simulados, sem validação de sensores/motor.

`src/shared/configurators.ts` define IDs, projetos e capacidades: axes/buttons/parameters/profiles/calibration/backup/diagnostics. `validatedConfigurators` permanece vazio para as integrações de catálogo abaixo, que não correspondem ao Wheel Standard exp2.

Um manifesto pode referenciar um ID, mas isso não injeta código nem registra protocolo. A página de detalhes só considera registros locais implementados. Uma futura integração deve declarar reconhecimento confiável, transporte, permissões, versão do protocolo e capacidades realmente testadas. Não identifique firmware pelo MCU, VID/PID isolado ou nome do projeto.

Previstos: Arduino FFB Wheel, OpenFFBoard, Odrive-Wheel, FreeJoy, DSW Wheel Firmware e projetos ESP32/Arduino. São propostas, não suporte declarado. EMC FFB V2 também não possui configurador.

Componentes de leitura reutilizáveis: AxisReadout e ButtonReadouts no testador, Feedback, DeviceSelector e primitivas Button/Input/Dialog. Parâmetros editáveis, perfis, calibração e backup devem ser adicionados quando houver protocolo real; não há sliders ou botões que simulem essas operações.

Configuradores futuros devem compartilhar HardwareDiscovery/PortRegistry, recusar recursos ocupados e exigir ações explícitas para escrita. Force Feedback e comandos de motor permanecem fora desta entrega.
