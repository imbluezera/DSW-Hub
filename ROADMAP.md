# Roadmap — Community Projects & Firmware Installation

## Entrega 0.3.0

- IDE arquivada, navegação reorganizada, Monaco e dependências removidos.
- Registry local e manifestos versionados/estritos; quatro integrações planejadas.
- Detalhes condicionais, resolução exata de variantes e verificação local de integridade.
- Device Center/monitoramento compartilhado, Serial Monitor em Ferramentas e testador de entradas com limites explícitos.
- Sem gravadores, FFB, protocolos especulativos ou firmware distribuído.

## Próximas etapas dependentes de decisão

1. Confirmar qual projeto e método de gravação serão os primeiros: fonte original, autor, licença, placa exata, memória, artefatos oficiais, hashes, recuperação e procedimento de bancada.
2. Implementar um único adaptador com versão/hash da ferramenta, validação de dispositivo/formato/endereço, reserva de recursos, confirmação, cancelamento e verificação real. Nenhuma gravação do volante existente está autorizada nesta entrega.
3. Completar um manifesto real e suas seções de hardware/BOM/pinagem/montagem. Não transformar entradas planejadas em suporte presumido.
4. Definir política de distribuição/download: origem/pinning/assinatura de catálogo, redirecionamentos HTTPS, limites, cache e falhas. Só então sincronizar manifests de um repositório GitHub público, sem servidor próprio.
5. Implementar configurador de um firmware com protocolo documentado e permissões específicas; perfis/calibração/backup somente quando suportados e validados.
6. Validar EMC FFB V2 em leitura física e mapear limitações do Chromium. Se insuficiente, avaliar um backend nativo adicional, com revisão de licença/distribuição, sem write/FFB automático.
7. CI Windows, assinatura do executável, testes de hotplug/serial físico/acessibilidade e matriz de plataformas.

Integrações previstas: Arduino FFB Wheel, OpenFFBoard, Odrive-Wheel e DSW Wheel F401. FreeJoy e outros projetos comunitários dependem de fonte e escopo próprios. Nenhuma dessas integrações possui configurador ou gravação funcional neste snapshot.

Histórico IDE: archive/workshop-ide-2026-12-04. O roadmap embarcado antigo em docs/EMBEDDED_DEVELOPMENT_ROADMAP.md é histórico, não direção atual.
