# Controller Tester — leitura, sem Force Feedback

## Escolha de backend

Foi escolhida a Gamepad API incluída no Chromium/Electron, sem adicionar binding nativo ou biblioteca. O Chromium tem [backend Windows Raw Input](https://chromium.googlesource.com/chromium/src/+/HEAD/device/gamepad/raw_input_data_fetcher_win.cc), entre outros backends; as categorias genéricas joystick/gamepad/multi-axis são registradas no código de plataforma. Isso não constitui suporte universal a volantes e pedais DIY.

Foram avaliadas alternativas: DirectInput exigiria binding/helper e validação/distribuição adicionais; Raw Input próprio exigiria janela de mensagens e parser de descritores/reports; node-hid isoladamente só enumera ou fornece bytes sem significado universal. Abrir HIDs desconhecidos e adivinhar seu protocolo não foi adotado. A documentação [Microsoft Raw Input](https://learn.microsoft.com/en-us/windows/win32/inputdev/using-raw-input) descreve esse registro de dispositivos; a [especificação Gamepad](https://www.w3.org/TR/gamepad/) define o modelo de valores/mapeamento do navegador. Nenhum código dessas fontes foi copiado para criar helper nativo.

## Implementação

`ChromiumControllerSource`/`sampleGamepad` em src/renderer/hardware/controllers.ts copiam somente identificação, conexão, timestamp, eixos e botões. Nenhum atuador é copiado/acionado. ControllerTester usa requestAnimationFrame, aproximadamente 30 leituras/s, iniciado pelo usuário. Pausa em documento oculto/sem foco e rotula valores antigos; encerra ao parar ou sair da página.

AxisReadout e ButtonReadouts são reutilizáveis. Eixos têm nomes genéricos e valores numéricos recebidos, sem graus, inversão, deadzone ou nomes de pedais. O indicador visual limita a faixa, mas o número fora de [-1,1] permanece visível com aviso. Botões mostram valor, pressed e estado. Inteiros brutos de HID, resolução física e calibração não são disponibilizados pela API.

POV/hat bruto não é exposto separadamente de forma universal. Somente mapping standard permite apresentar D-pad dos botões 12–15; não se declara ângulo de POV. Em dispositivos não padronizados, um eixo desconhecido não é convertido em hat por heurística.

Seleção usa índice e nome expostos pelo navegador. Após uma perda observada, é necessário selecionar de novo; um índice reutilizado não autoriza selecionar outro nome. Identidade física de unidades idênticas não é garantida pela API. Não há inferência de firmware ou associação automática com HID de mesmo VID/PID.

## Limites e teste do EMC FFB V2

Gamepad API depende de contexto seguro, foco e ativação por entrada; o app local Electron foi exercitado, mas identificação HID não prova exposição ao navegador. Compatibilidade física do volante STM32F401CCU6/EMC FFB V2 ainda deve ser confirmada pelo usuário, mantendo a potência do motor desligada e usando somente USB para leitura.

Abra Dispositivos → Iniciar leitura → pressione um botão no controle → selecione-o, caso apareça. Observe eixos/botões e copie diagnóstico redigido caso não apareça. Não grave firmware, instale drivers ou use testes de efeitos para tentar resolver nessa etapa. O Hub não tem protocolo/configurador EMC FFB V2, não energiza motor e não envia efeitos.

Os testes automatizados de variação de eixos/botões/desconexão usam uma Gamepad API explicitamente simulada e rotulada. Eles verificam o fluxo da interface, não a compatibilidade de um volante físico. Um futuro backend nativo deverá ter contrato somente leitura, licença compatível e validação independente.
