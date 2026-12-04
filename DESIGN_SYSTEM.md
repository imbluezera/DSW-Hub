# DSW Underground

**BUILD YOUR OWN. DRIVE YOUR WAY.**

Linguagem editorial inspirada em cultura JDM, oficinas independentes e publicações automotivas japonesas. A Home concentra impacto visual; formulários técnicos priorizam leitura e previsibilidade. A arte em Artwork.tsx é um desenho vetorial original, sem fotos, logos ou assets externos. 自作 significa “feito por si mesmo”; 共同 significa colaboração; 自由に作る significa criar livremente.

## Tipografia

| Token | Fonte local | Uso |
|---|---|---|
| --font-display | Barlow Condensed 700/800 | Títulos e manifesto |
| --font-ui / --font-sans | Inter 400/500/600 | Interface e textos |
| --font-mono | IBM Plex Mono 400 | Metadata, índices, HEX |
| --font-jp | Noto Sans JP 400 | Caracteres japoneses |

Fontes distribuídas por pacotes Fontsource com licença OFL-1.1. Nenhuma requisição a Google Fonts. Escala de títulos fluida; interface usa rem; metadata tem mínimo de .75rem. Layout mantém margens de 25–40px e gaps de 14–24px. Bordas de 1px, raios de 3–4px, sem sombras decorativas.

## Tokens semânticos

background, surface, elevated, foreground, mutedForeground, accent, accentForeground, border, input, hover, selection, focusRing, success, warning, error, info. O nome camelCase do JSON é convertido para CSS kebab-case (`mutedForeground` → `--muted-foreground`).

Tailwind e as primitivas locais mapeia background/foreground diretamente; card→surface; popover→elevated; primary→accent; secondary→elevated; muted→surface; accent de interação→hover; destructive→error; ring→focusRing. O estado de hover nunca substitui o destaque editorial global. Inputs usam superfície própria e borda semântica.

## Temas oficiais

| Tema | Fundo | Painel | Texto | Destaque |
|---|---|---|---|---|
| Akai | #101010 | #1B1B1B | #F1F0E9 | #E33939 |
| Midnight | #100E17 | #1B1825 | #EEEAF5 | #A58AEE |
| Touge | #101612 | #19221C | #E8EEE6 | #8BC69B |
| Amber | #15130F | #211E17 | #F2EADB | #E8AD49 |
| Panda | #ECEAE3 | #F7F5EF | #191919 | #BD292B |
| Aozora | #0E141D | #18212D | #E8EEF6 | #5B9AEF |

Akai é padrão e Panda é claro. Cores de segurança são distintas, com contraste ≥4,5:1 sobre o painel e rótulos/símbolos independentes da cor. O Theme Studio verifica texto/fundo, texto/painel, texto/elevado, texto secundário, botão, foco e estados semânticos. Avisos permitem decisões conscientes do autor; não certificam conformidade WCAG completa.

## Comportamento

Na Phase 02, Workshop/Board Manager/Serial Monitor mantêm os mesmos tokens, bordas, fontes e raios. O layout técnico usa explorer, abas, editor central, barra de ferramentas e console redimensionável, sem composições editoriais que prejudiquem a leitura de código. O Monaco deriva as cores de texto, fundo, seleção, foco, sintaxe e erros dos tokens do tema ativo. Arquivos não salvos, workspace sem confiança, conexão serial e operações em andamento têm rótulos reais; números de memória só aparecem após saída correspondente do compilador.

Sidebar recolhível e persistente, com nomes acessíveis quando recolhida. Rotas vazias sempre informam o estado de desenvolvimento. Projetos e arte possuem rótulos demonstrativos. Diálogos Radix restauram foco e suportam Escape. Sem animações de entrada; rotação automática é opcional, desativada por movimento reduzido, configuração local, foco e hover. O banner mantém controle manual.

## Direção Community Foundation

A IDE foi descontinuada na versão 0.3.0. A sidebar usa WORKSPACE, DISCOVER, COMMUNITY e SYSTEM; Serial Monitor fica em Ferramentas. Catálogo/detalhes/Device Center/Firmware Manager usam os tokens e primitivas existentes, sem novos tokens ou alteração dos temas. Arte conceitual é rotulada e não representa hardware homologado. Seções ausentes não viram documentação fictícia.

Contagens de hardware indicam interfaces observadas, não estatísticas de uso. Estados desconhecido/desconectado/ausente são distintos. Diagnóstico oculta identificadores por padrão. Eixos/botões usam indicadores com valores reais da API e nomes genéricos; valores pausados são identificados. Gravação indisponível permanece desabilitada com explicação, sem progresso simulado.
