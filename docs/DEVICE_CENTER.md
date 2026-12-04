# Device Center

Rota /devices, implementada em `src/renderer/pages/DeviceCenter.tsx`. Cabeçalho DSW, indicador de monitoramento, atualização manual, contagens e filtros de jogos/serial/DFU/programadores/outras interfaces. Dados vêm do monitor compartilhado no main, não de exemplos estáticos.

Cards mostram apenas produto/fabricante/VID/PID/COM/usage/interface disponíveis. Conectado, desconectado e fonte indisponível são estados distintos. Observações de uma fonte com erro ficam antigas/desconhecidas e não contam como conexão atual. Categorias vazias não significam que a API está funcionando: a UI também apresenta a saúde dos providers.

Cards de um grupo podem representar interfaces do mesmo aparelho; a correlação é rotulada. Não é reconhecimento de firmware. Ausência de fabricante/nome/série não é preenchida com suposições.

Uma porta COM pode ser escolhida e reutilizada em Ferramentas → Serial Monitor. O botão Conectar ainda exige consentimento DTR/RTS e não envia texto automaticamente. Uma placa puramente HID/DFU não precisa ter COM. Programadores detectados por descritores não recebem um botão de gravação funcional.

Copiar diagnóstico oculta identificadores por padrão; a checkbox permite mostrar/incluir os identificadores locais para investigação consciente. O diagnóstico não é enviado a servidores. Capturas de tela ou a opção sensível podem revelar informação local; revise antes de compartilhar.

O testador inferior usa backend Chromium somente após Iniciar leitura. Um HID enumerado não é automaticamente uma leitura suportada. Não há configurador específico registrado ou comandos de calibração/FFB.
