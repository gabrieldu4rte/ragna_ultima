# Folhas de sprite do projeto

- `classes/` → corpos das classes (`... Classes (Male) - <Classe>.png`) e cabeças por cor
  (`... Heads (<Família>) - <Cor>.png`). Ajustes de encaixe da cabeça: `classes/rig-overrides.json`.
- `monsters/` → folhas de monstros (`... Enemies - <Nome>.png`). Os quadros de cada pose ficam em
  `monsters/monsters.json`; um monstro só aparece no app depois de ter entrada lá.

- `backgrounds/` → cenários 16:9 do menu da cena. Nome e faixa de chão: `backgrounds/backgrounds.json`.

Detalhes no README principal.

> Atenção: os arquivos desta pasta vão junto no build. Se fizer deploy público na Vercel,
> eles ficam acessíveis a quem tiver o link.
