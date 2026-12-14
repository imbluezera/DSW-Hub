# DSW // HUB

**BUILD YOUR OWN. DRIVE YOUR WAY.**

DSW Hub **0.3.0 — Community Foundation** é um aplicativo desktop gratuito para conhecer projetos DIY de simulação, preparar a instalação de firmwares pré-compilados e consultar dispositivos. Não é mais uma IDE. A direção oficial é: **escolher projeto → consultar hardware/pinagem → escolher variante → instalar quando houver adaptador validado → configurar → testar**.

## Estado real

Atualização 14/12/2026: **Wheel Standard 0.4.0-exp2 / OpenFFBoard 1.17.1** possui configurador funcional no Device Center, ajustes voláteis via CDC, perfis locais e leitura HID direta de oito eixos/64 botões. Veja [uso e limites](docs/WHEEL_STANDARD_INTEGRATION.md). As demais integrações do catálogo continuam planejadas; gravação permanece indisponível.

- Design DSW Underground, seis temas oficiais, Theme Studio, temas personalizados, banners e preferências preservados.
- Catálogo local de manifestos JSON validados. Arduino FFB Wheel, OpenFFBoard, Odrive-Wheel e DSW Wheel F401 estão cadastrados **como integrações planejadas**, sem firmware, pinagem ou compatibilidade fictícios.
- Detalhes reutilizáveis mostram somente seções com conteúdo. Autoria/licença/origem ainda não confirmadas ficam explicitamente ausentes, sem presumir MIT para firmware externo.
- Firmware Manager resolve combinações exatas de versões/opções declaradas. A fundação permite conferir arquivo local contra tamanho/SHA-256 do manifesto; o catálogo inicial não possui releases para instalar.
- **Nenhuma gravação disponível.** Lista de flash adapters vazia, botão bloqueado e nenhuma API IPC de upload. Download gerenciado, instalação de gravadores e configuradores específicos são futuros.
- Device Center com descoberta passiva compartilhada, monitoramento periódico, categorias, diagnóstico com identificadores ocultos por padrão e seleção serial compartilhada.
- Serial Monitor em **Ferramentas**, abertura manual confirmada por possível reset DTR/RTS, exclusividade, RX/TX explícito e exportação de log.
- Testador de controles usa leitura Gamepad API do Chromium. HID detectado não garante compatibilidade com esse backend. Sem Force Feedback, alteração de parâmetros ou nomes/ângulos de eixos inventados.

## Executar

Node.js 22.16+ ou versão compatível e npm. Windows x64 é a plataforma inicial validada.

```powershell
npm ci
npm run dev
```

O postinstall e os hooks de execução preparam o Electron. Se scripts foram desativados: `npm run setup:electron`. Avisos de scripts pendentes não exigem liberar indiscriminadamente os scripts das dependências. SerialPort/node-hid/USB usam prebuilds nativos; outras arquiteturas exigem validação própria. Nenhum driver é instalado pelo Hub.

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm start` abre a saída compilada. `npm run package` gera portável Windows em release/, sem assinatura digital. Empacotamento ainda usa npmRebuild:false; não há auto-update.

## Arquivo da IDE

Workshop, Board Manager, Monaco, edição de fontes, FQBN e compilação interativa foram retirados da versão principal. A referência Git local **archive/workshop-ide-2026-12-04**, commit-base **2c6a0f20d1902d8adb47872c53b04a80f8fac153**, preserva a implementação e seus testes. A mudança é desenvolvida na branch **refactor/community-projects**. Não houve reescrita de histórico, exclusão de projetos pessoais ou limpeza de firmwares/toolchains do usuário.

A validação AVR/STM32 anterior pertence ao arquivo histórico. Não existe promessa de compilar na versão principal atual. Mantenedores desenvolvem/compilam fora do Hub; usuários finais selecionam releases publicadas. Documentos antigos de Workshop/Board Manager em docs/ são históricos, não instruções da versão 0.3.0.

## Testar um volante STM32F401CCU6 com EMC FFB V2

1. Mantenha a alimentação de potência/motor desligada. Esta etapa é apenas leitura por USB, sem gravar ou trocar o firmware existente.
2. Abra **Dispositivos** e atualize. Um controle HID pode existir sem porta COM; isso é normal. Consulte Usage Page/ID e fabricante sem presumir o firmware pelo MCU.
3. Clique **Iniciar leitura de entradas**, mantenha o Hub em foco e pressione um botão no controle. Se aparecer na lista do Chromium, selecione-o e observe eixos/botões, sem atribuir graus ou nomes de pedais.
4. Se HID aparece mas a lista de leitura não mostra o controle, registre essa limitação de backend. Não instale drivers nem altere firmware para tentar contorná-la nesta fase. Encerre a leitura e copie o diagnóstico redigido para investigação.
5. Se houver COM e desejar o monitor, selecione a porta em Dispositivos e abra **Ferramentas → Serial Monitor**. A porta só abre após confirmação; pode haver reset DTR/RTS. Não envie comandos desconhecidos.

EMC FFB V2 não possui configurador/protocolo implementado. Compatibilidade física de leitura, POV bruto e calibração desse volante ainda precisam de teste do usuário. Nenhum efeito de força é enviado.

## Documentação

- [Estado do código e validações](PROJECT_STATUS.md)
- [Arquitetura](ARCHITECTURE.md), [Design System](DESIGN_SYSTEM.md), [Temas](THEME_FORMAT.md), [Instruções](AGENTS.md)
- [Manifestos](docs/PROJECT_MANIFEST.md), [Firmware Manager](docs/FIRMWARE_MANAGER.md), [Flash adapters](docs/FLASH_ADAPTERS.md)
- [Hardware](docs/HARDWARE_ARCHITECTURE.md), [Device Center](docs/DEVICE_CENTER.md), [Testador](docs/CONTROLLER_TESTER.md), [Validação](docs/HARDWARE_VALIDATION.md)
- [Configuradores](docs/DEVICE_CONFIGURATORS.md), [Contribuições](docs/COMMUNITY_CONTRIBUTIONS.md), [Roadmap](ROADMAP.md)
- [Créditos/licenças](THIRD_PARTY_NOTICES.md)

Código oficial: https://github.com/imbluezera/DSW-Hub. Não há servidor próprio, conta obrigatória ou sincronização remota nesta entrega. O endereço Discord não foi anunciado.
