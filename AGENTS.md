# DSW Hub — direção Community Foundation

Leia README.md, ARCHITECTURE.md, PROJECT_STATUS.md, DESIGN_SYSTEM.md e THEME_FORMAT.md antes de alterar o projeto.

- O Hub não é uma IDE. Mantenedores desenvolvem e compilam externamente; a experiência principal usa projetos e firmwares pré-compilados. Não reintroduza Monaco, Board Manager, compilação interativa, fontes ou FQBN na navegação principal.
- A implementação IDE está na referência archive/workshop-ide-2026-12-04. Preserve o histórico e trabalhe em branch específica. Nunca apague projetos, firmware, toolchains ou preferências pessoais para uma migração.
- Preserve identidade DSW Underground, superfícies opacas, bordas finas, raios discretos e tipografia editorial. Sem gradientes, glassmorphism, dashboards SaaS ou estatísticas inventadas.
- Use tokens semânticos. Akai é padrão, oficiais são imutáveis, preferências/temas mantêm schema existente. Mudanças de tokens/formato exigem schema e migração. Importe só JSON validado, limite .dswtheme 32 KiB; nunca interprete como HTML/CSS/JS/comandos.
- Preserve contextIsolation:true, nodeIntegration:false, sandbox:true e IPC nomeado com schemas estritos/validação de remetente. Não exponha shell, filesystem, invoke, USB/HID genérico ou caminhos arbitrários ao renderer.
- Reutilize HardwareDiscovery, SerialMonitorService, PortRegistry e ProcessRunner. Não crie serviços duplicados. Enumeração passiva e leitura de controles não autorizam gravação, FFB, comandos de motor, mudanças de driver ou protocolos especulativos.
- Serial somente manual, com confirmação sobre reset DTR/RTS, porta enumerada e posse exclusiva. Uma falha de provider significa estado desconhecido, não desconexão física.
- O testador lê Gamepad API; não confunda detecção HID, entrada exposta pelo Chromium e dispositivo físico. Não invente eixos de pedais, graus ou POV bruto. Não copie atuadores/haptics ao modelo de leitura.
- Manifestos são dados não confiáveis: schema versionado/estrito, IDs únicos, HTTPS, referências/variantes/regiões consistentes. Nenhum campo de comando, script ou flags de ferramenta. Conteúdo comunitário é texto escapado. Integrações planejadas não têm artefatos ou documentação inventados.
- Gravação só poderá ser habilitada com adaptador implementado e validado, ferramenta de fonte/versionamento/hash conhecidos, dispositivo compatível, reserva de recursos e confirmação específica. Nesta entrega validatedFlashAdapters permanece vazio e não existe upload IPC. Não grave STM32F401CCU6.
- Preserve créditos/licenças. Dependências gratuitas/permissivas com versões fixas e lockfile; fontes/assets locais. Reavalie licenças de cada firmware/ferramenta antes de distribuir, sem presumir MIT.
- Repositório oficial https://github.com/imbluezera/DSW-Hub; não invente Discord. Não implemente servidor próprio ou sincronização remota sem novo escopo.
- Antes de entregar: lint, typecheck, testes, build e E2E; inspecione capturas. Respeite movimento reduzido, teclado, foco e desktop 1280–2560 sem overflow. Use perfis temporários exclusivos para testes.
- Identifique mocks/simulações como testes. Separe testes físicos, ausência de hardware e limitações. Nunca declare resultados não executados ou publique diagnósticos com identificadores pessoais por padrão.
