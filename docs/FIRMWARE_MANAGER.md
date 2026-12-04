# Firmware Manager — fundação, sem gravação

O produto usa firmware desenvolvido/compilado externamente. A IDE foi descontinuada; não existe compilação automática ou FQBN na experiência principal.

## Implementado

- `src/renderer/pages/FirmwareManager.tsx`: seleção de projeto/release, escolhas provenientes do manifesto, resolução exata de variante e seleção de placa/método compatíveis com a variante.
- Instruções de conexão, recuperação e pós-instalação vêm do projeto, quando existentes.
- `DeviceSelector` compartilha descoberta e seleção. AVRDUDE/esptool usam categoria serial; DFU-util usa DFU; OpenOCD usa programador. Nenhum deles exige COM por padrão fora do transporte serial.
- `src/main/firmware/manager.ts`: resolve novamente o catálogo local no main antes de abrir diálogo. Não aceita um caminho, URL, hash ou comando fornecido livremente pelo renderer.
- Arquivo escolhido: extensão, arquivo regular, tamanho declarado até 64 MiB e SHA-256 exatos; verificações básicas de cabeçalho para ELF/HEX/UF2. Retorno declara apenas integridade verificada.
- UI de revisão e botão de gravação bloqueado. Não há resultado ou progresso fictício.

## Estado do catálogo

As quatro integrações iniciais não têm releases. A interface informa “ainda sem firmware publicado”; não inventa versões ou caminhos de download. A seleção de variantes/inspeção positiva foi validada com fixtures somente em testes, não com um firmware comunitário distribuído.

## Fluxo preparado

1. Projeto/release e opções publicadas.
2. Placa e método declarados, instruções e interface física adequada.
3. Compatibilidade de metadata, arquivo e integridade.
4. Revisão pelo usuário.
5. **Futuro:** confirmação nativa específica, reserva de recursos, gravação por adaptador homologado, verificação real e pós-instalação.

Nem seleção de dispositivo, nem hash correto, nem uma declaração validated no manifesto habilitam gravação. O backend atual não possui comando de upload. O token de resultado de inspeção não é uma sessão de gravação.

## Não implementado

Download/cache gerenciado, assinatura de catálogos, instalador de ferramentas de flash, execução de gravadores, atualização automática, parser completo de compatibilidade de imagens, backup de dispositivo, cancelamento de flash ou verificação em bancada. Uma URL de artefato é metadata para distribuição futura; o Hub não a baixa automaticamente.

O uso de `memorySize` não substitui interpretar segmentos/endereços reais de ELF, registros HEX ou UF2 antes de implementar qualquer escrita. O primeiro método/projeto físico será definido em outra etapa.
