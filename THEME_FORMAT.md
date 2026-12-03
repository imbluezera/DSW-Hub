# Formato .dswtheme — schemaVersion 1

Um tema é um arquivo JSON UTF-8 com extensão `.dswtheme`, no máximo **32 KiB (32.768 bytes)**. Não é um pacote executável. É possível criá-lo no Theme Studio ou em um editor de texto e compartilhá-lo como arquivo.

## Exemplo completo

```json
{
  "schemaVersion": 1,
  "id": "garage-night",
  "name": "Garage Night",
  "author": "Seu nome",
  "description": "Um tema independente para o DSW Hub.",
  "version": "1.0.0",
  "appearance": "dark",
  "tokens": {
    "background": "#101010",
    "surface": "#1B1B1B",
    "elevated": "#27272B",
    "foreground": "#F1F0E9",
    "mutedForeground": "#A9A8A3",
    "accent": "#E33939",
    "accentForeground": "#101010",
    "border": "#3C3C40",
    "input": "#1B1B1B",
    "hover": "#303034",
    "selection": "#45343C",
    "focusRing": "#E33939",
    "success": "#8BC69B",
    "warning": "#E8AD49",
    "error": "#FF8589",
    "info": "#80B5FC"
  }
}
```

## Regras de validação

- Todos os campos e todos os 16 tokens são obrigatórios. Objetos desconhecidos e propriedades extras são rejeitados em ambos os níveis.
- schemaVersion: número literal 1; versões futuras exigirão migração explícita.
- id: 1–80 caracteres, somente letras ASCII, números, hífen e underscore. Não é caminho de arquivo. Ao importar, o aplicativo atribui um novo id `custom-<UUID>` para evitar sobrescrever temas oficiais ou locais.
- name: string sem espaços externos, 1–60 caracteres; author: até 100; description: até 500. Strings são texto, renderizadas com escape pelo React.
- version: três componentes numéricos, ex.: 1.0.0. appearance: `dark` ou `light`.
- Tokens: somente `#RRGGBB`, seis dígitos hexadecimais, maiúsculos ou minúsculos. Alpha, nomes CSS, `var()`, `url()`, expressões e valores arbitrários não são aceitos.
- Máximo de 100 temas personalizados no perfil.
- O schema executável é `src/renderer/themes/schema.ts` (Zod strict). Ele também valida exportações e armazenamento.

## Criar e compartilhar

1. Abra Theme Studio, duplique um oficial ou use Criar tema.
2. Edite metadata, color pickers ou campos HEX. A prévia fica restrita ao editor; o resto da aplicação mantém o tema ativo.
3. Revise os avisos de contraste (4,5:1 para texto normal; 3:1 para foco).
4. Use Salvar e aplicar para persistir. Cancelar mantém o tema anterior. Exportar rascunho exige campos válidos, mas não salva o tema na biblioteca.
5. Use Exportar na biblioteca para salvar o arquivo `.dswtheme`.
6. A outra pessoa usa Importar, revisa a prévia e salva para adicionar à sua biblioteca. Importar não aplica automaticamente.

Não inclua scripts, CSS, HTML, caminhos locais ou comandos. Arquivos com propriedades não reconhecidas são rejeitados. Conteúdo textual jamais é avaliado ou inserido como HTML. Um futuro catálogo público no GitHub deverá passar pela mesma validação; nenhuma busca remota existe nesta fase.
