# Contribuir com projetos e firmware

O código oficial é https://github.com/imbluezera/DSW-Hub. O catálogo atual é local e revisado com o código; não há servidor próprio nem sincronização automática.

Para propor uma integração:

1. Confirme o repositório original, autores/contribuidores e licenças de hardware, documentação, firmware e ferramentas. A licença MIT do Hub não cobre automaticamente conteúdo externo.
2. Crie um manifesto v1 estrito conforme PROJECT_MANIFEST.md. Comece como planned até haver origem, suporte e artefatos verificáveis. Não atribua hardware/pinagem ou testes que não ocorreram.
3. Forneça versões e arquivos pré-compilados pelo mantenedor, hashes SHA-256, tamanhos, variantes exatas e combinações disponíveis. Não envie scripts/flags de shell ou requisitos de compilação ao usuário final.
4. Documente placa/MCU, memória/endereço quando aplicável, BOM, pinagem, conexões, método de gravação, recuperação e pós-instalação. Inclua arquivos 3D e esquemas somente se existentes e licenciados.
5. Um método de flash exige implementação independente, ferramenta/versionamento/hash conhecidos, reserva de porta/dispositivo, confirmação e teste real controlado. Não habilite o botão apenas por existir um manifesto.
6. Teste schema, referências, combinações indisponíveis, integridade, navegação e temas. Separe simulações e testes físicos. Remova identificadores pessoais dos diagnósticos antes de publicar.

Assets atuais são ilustrações locais. URLs de documentação são abertas pelo navegador somente por ação do usuário; texto não é avaliado como HTML ou código. Uma futura proposta de sincronização deverá especificar revisão e autenticação do catálogo antes de qualquer download automático.

Não há processo de contribuição que autorize gravar o volante do usuário, instalar drivers silenciosamente, remover proteções ou executar efeitos de motor.
