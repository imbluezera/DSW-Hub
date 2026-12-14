# Wheel Standard · integração inicial

Alvo exato: DSW Wheel Standard 0.4.0-exp2, protocolo público OpenFFBoard 1.17.1. Adapter escrito independentemente a partir dos contratos do firmware; nenhum código de configurador externo copiado, nenhuma dependência nova. O Hub continua sem compilação ou gravação.

O painel visual mostra um volante SVG DSW que acompanha o X HID quando o encoder está pronto e a amostra é recente. O ângulo exibido é calculado pela posição signed16 e metade da rotação confirmada, já incluindo a inversão do firmware; não é leitura independente do encoder. O slider e os presets de rotação editam apenas o rascunho. Com movimento reduzido, a arte permanece estática.

As sete barras auxiliares mostram saída HID signed16. A seleção ADC/ADS1115 aponta o canal mapeado; os botões Min/Máx abrem editores numéricos dos limites desse canal. Nenhum botão captura o HID como valor bruto de calibração. Canais compartilhados mostram os mesmos limites. Toda alteração exige **Aplicar ajustes em RAM**; para canais sem calibração válida, defina mínimo menor que máximo. Sem amostra recente, as barras informam leitura indisponível.

Em **Dispositivos**, selecione a CDC candidata e use **Conectar Wheel Standard**. Confirme o risco de reset DTR/RTS. A interface consulta identidade/versão, mapa Standard, configurações e diagnóstico; somente firmware compatível permanece conectado. A serial fica reservada ao configurador. Desconecte nele antes de usar o Serial Monitor.

Direção/ganhos, filtros e canais ficam em grupos recolhíveis. Edite valores e use **Aplicar ajustes em RAM**; cada SET recebe confirmação GET. Não há transação atômica: se uma operação falhar, parte pode já estar aplicada; releia antes de salvar perfil. Ajustes são bloqueados enquanto atuação lógica está ativa. Centralizar é ação separada, somente com encoder pronto; não integra perfis.

ADC locais são canais 0–5; ADS1115 são 6–9. Os sete slots HID auxiliares apontam para esses dez canais, sem anunciar dez eixos simultâneos ou atribuir nomes de pedais. Limites manuais requerem min<max; defaults min/max invertidos indicam ausência de calibração válida. Alguns defaults legíveis (observados filterCfFreq=500 e apin.mask=255) excedem a allowlist SET: podem ser exibidos, mas não reaplicados silenciosamente. Perfis omitem esses valores e pares sem calibração válida, informando a quantidade.

**Perfis locais** salva somente configurações lidas válidas, até 20 perfis, schemaVersion 1, firmware exato. Revisar carrega o rascunho; aplicar é outra ação explícita. Reabrir/reconectar nunca transmite um perfil. localStorage usa `dsw-hub.wheel-standard.profiles.v1`, sem alteração das preferências existentes. Não há importação de arquivos/código, backup de firmware ou persistência na placa.

**Iniciar HID Standard** exige selecionar e confirmar a interface de entrada. A associação ao CDC é manual: VID/PID experimental compartilhado não autentica aparelho e o Windows pode informar série diferente na COM. Somente entrada ID1 de 24 bytes é decodificada (25 incluindo report ID); PID ID2 é ignorado. Eixos signed16 e 64 bits de botões, sem graus derivados, POV ou atuadores no modelo. A tela marca amostras antigas; encerrar HID ou desconectar fecha o handle.

Diagnóstico CDC em foco a cada 3 s, 15 s em segundo plano e backoff de 30 s em erro; valores de configuração são consultados ao conectar/reler e após ajustes, entradas usam HID. Ao sair do Device Center não há polling CDC automático; conexão permanece até desconectar/fechar. Erro de provider mantém estado desconhecido, enquanto remoção confirmada reconcilia a serial. Timeout CDC invalida a fila até reconectar, sem retries de escrita. O renderer recebe somente operações nomeadas; remetente e schemas continuam validados no main.

`sys.save` e `apin.autocal` não são enviados: persistência e autocalibração estão indisponíveis no exp2. Nenhuma habilitação de motor, PID output/feature report, troca de driver, GPIO arbitrário ou gravação de firmware faz parte do adapter.

## Evidência e limites

14/12/2026: teste físico somente leitura autorizado nesta sessão via Electron, perfil temporário exclusivo: 65 consultas CDC, 56 configurações, HID oito eixos/64 botões, exp2/1.17.1 confirmado, armazenamento volátil e atuação lógica desabilitada. MT6701 reporta ready=0; entradas neutras não comprovam sensores. Nenhum SET/centralização/save/autocal ou output/feature report enviado. Capturas locais em artifacts/ (ignoradas, não publicadas).

Testes host simulam respostas do firmware e exercitam validação, fila, erro, timeout, leitura de confirmação, perfis e teclado. Não são evidência de configuração física ou calibração elétrica. E2E físico separado é opt-in com `DSW_WHEEL_READ_ONLY=1`; exige autorização de sessão para abrir CDC. A suíte comum pula esse teste. Firmware de referência apenas consultado; não modificado nem redistribuído.
