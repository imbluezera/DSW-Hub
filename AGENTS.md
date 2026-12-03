# DSW Hub — instruções para futuras sessões

Leia README.md, ARCHITECTURE.md, DESIGN_SYSTEM.md e THEME_FORMAT.md antes de alterar a base.

- Preserve a identidade DSW Underground: tipografia editorial condensada, superfícies opacas, bordas finas, cantos discretos e composição automotiva. Sem estética SaaS genérica, gradientes, glassmorphism ou estatísticas inventadas.
- Use tokens semânticos em todas as interfaces. Cores literais apenas nos temas, valores de fallback e arte justificada. Mapeie as primitivas de interface aos mesmos tokens.
- Akai é o padrão; temas oficiais são imutáveis. Novos tokens ou mudanças de formato exigem atualização de schema, migração e documentação.
- Importe somente JSON validado pelo schema estrito e mantenha o limite de 32 KiB. Nunca interprete strings de tema como HTML, CSS, JS, caminhos ou comandos.
- Renderer sem Node, sandbox ligado, contextIsolation ligado. Preload mínimo; não exponha IPC genérico, shell ou filesystem. Caso uma fase futura precise de IPC, use canais específicos, valide remetente e payload no main.
- Phase 02 autoriza descoberta passiva COM/HID/USB DFU, monitor serial manual e execução controlada do Arduino CLI para builds. Exija Workspace Trust antes de compilar e confirmação para instalar cores/bibliotecas ou abrir portas. Não implemente upload, alterações de drivers, comandos de motor ou integração de firmware externo sem novo escopo explícito. Nunca simule resultados como dados reais.
- Mantenha main, preload, renderer, temas, banners, dados demonstrativos e persistência separados. Workshop usa contratos em src/shared, serviços em src/main/workshop e UI em src/renderer/workshop. Nenhuma API genérica de shell, IPC ou filesystem deve atravessar o preload. Prefira componentes pequenos, TypeScript estrito e dados declarativos.
- Use dependências gratuitas, permissivas, versões fixas e package-lock.json. Preserve licenças e atualize THIRD_PARTY_NOTICES.md e licenses/DEPENDENCIES.md ao mudar dependências.
- Fontes e assets devem permanecer locais; nenhuma conta externa ou servidor é obrigatório. Não invente endereços Discord/GitHub.
- Respeite prefers-reduced-motion, navegação por teclado, foco e resoluções de 1280×720 a 2560×1440. Evite overflow horizontal.
- Antes de entregar: npm run lint, npm run typecheck, npm test, npm run build, npm run test:e2e. Faça revisão visual das capturas geradas; compilar não é prova de qualidade visual.
- Testes E2E usam perfis temporários exclusivos; nunca apague ou altere o perfil real do usuário.
- Documente limitações e resultados reais, sem declarar verificações que não foram executadas.

- Board Manager aceita fontes adicionais HTTPS com confirmação nativa. Preserve additional_urls ao inicializar o CLI. Pacotes ficam em workshop/d para limitar caminhos do GCC; migre dados sem mesclar ou apagar instalações existentes. Opções/FQBN vêm de board details, nunca de presets inventados. Separe logs build/packages e mantenha JSON de consultas fora dos consoles.
