# Fabula Ragnarok — Tela de Batalha

Tela de combate estilo JRPG para mesas de **Fabula Ultima** ambientadas em **Ragnarok Online**.
O mestre monta encontros numa janela de controle e projeta um "telão" sincronizado para os jogadores.

## Rodando

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # testes do reducer/regras
npm run build    # build de produção (dist/)
```

Deploy na Vercel: importe o repositório — `vercel.json` já define Vite/`dist`. O roteamento é por hash
(`#/telao`), então não precisa de rewrites.

## Uso

1. **Biblioteca** (esquerda): fichas de heróis e monstros. `+` adiciona ao encontro ativo, `✎` edita.
2. **Palco** (centro): clique numa unidade para selecioná-la.
3. **Inspetor** (direita): rodadas, cenário, PV inimigo visível; dano/cura de PV/PM/PI, status
   (Atordoado, Enfurecido, Envenenado, Abalado, Lento, Fraco), "já agiu" e "oculto" (emboscadas).
   Digite um valor e tecle **Enter** para aplicar dano em PV.
4. **Abrir telão dos jogadores** abre `#/telao` numa janela separada — compartilhe essa janela
   (Discord/OBS/projetor). Ela sincroniza automaticamente com o painel do mestre.

Regras de Fabula Ultima embutidas: **Crise** com PV ≤ metade, KO em 0 PV, PI apenas para heróis,
e inimigos repetidos recebem sufixo (Poring A, Poring B…).

## Personagens (classe + cabelo)

As folhas em `sprite-bank/classes/` são montadas em camadas:

- `... Classes (<Variante>) - <Classe>.png` → **corpo** da classe (ex.: `Classes (Male) - Knight.png`)
- `... Heads (<Família>) - <Cor>.png` → **cabeças**: cada linha é um penteado, cada arquivo uma cor

No editor de ficha, **Personagem (classe + cabelo)** permite escolher classe, conjunto de cabeças, cor e
penteado, com prévia das poses e ajuste fino da posição da cabeça. Novas classes, cores ou conjuntos
(ex.: `Heads (Female) - Blue.png`) aparecem sozinhos, bastando seguir o padrão de nome.

Como as folhas não têm grade fixa, o app as fatia automaticamente (faixas e colunas transparentes) e
identifica as poses pela convenção das folhas de RO:

| Pose | Origem |
|---|---|
| Batalha (em loop) | grupo de 5–8 quadros de pé quase iguais (balanço), na linha 6 |
| Ataque | grupo de 4–9 quadros de frente com mais movimento (linha 4 preferida) |
| Dano / KO | último grupo das linhas 0–2 que termina com o corpo deitado |
| Magia | pose de batalha + aura |

Frente e costas são distinguidas pelas cores (comparadas com o "parado" de frente e de costas).
Como as folhas não trazem pontos de encaixe, o **pescoço é rastreado quadro a quadro**: a região
pescoço/gola da pose de batalha vira um molde, procurado em cada quadro perto da posição anterior —
assim a cabeça acompanha o corpo mesmo quando braços ou armas sobem acima dele. O ponto de
partida é o "toco" do pescoço, achado pela cor de pele (ombreiras e capuzes podem ficar mais altos);
no KO, o ponto mais alto do corpo deitado (a cor de pele não serve ali: roupas rosadas passam no teste).

Nas folhas de cabeça só o cabelo muda entre penteados — o rosto é idêntico. Cada penteado é alinhado
ao penteado 1 comparando os pixels do rosto, então cabelos longos não deslocam mais a cabeça.

Se a detecção errar para alguma classe, corrija em `sprite-bank/classes/rig-overrides.json`:
`ready`/`attack` escolhem o grupo (`row`, `group`; sem eles vale o automático) e `flip` espelha;
`neckOffset` desloca a cabeça nas poses de pé, `attackNeckOffset` soma um ajuste só no ataque e
`deadHeadOffset` define o centro da cabeça deitada no KO em relação ao pescoço (padrão 2, -4 — o
mesmo para todas as cores e penteados). No KO o corpo fica deitado na diagonal, e o pescoço é o
ponto mais alto do corpo.
Hoje: o Monge usa o 1º grupo da linha 6 e o ataque automático, ambos espelhados; o Arruaceiro tem a
cabeça 3 px à esquerda (mais 5 px no ataque). "Cabeça X/Y" no editor ajusta o resultado por personagem.

No telão:
**⚔ Atacar** e **✦ Magia** (controles do combatente) tocam a animação; perder PV toca "dano";
PV 0 mostra o KO.

## Banco de sprites

Botão **Banco de sprites** (topo) lista todos os sprites por **Classes** e **Monstros**, com busca e
miniaturas animadas. `+ Ficha` cria uma ficha pronta (classe → herói, monstro → inimigo). No editor de
ficha, **Escolher do banco** troca o sprite de uma ficha existente.

O banco tem duas origens:

- **Pasta do projeto** — coloque imagens em `sprite-bank/classes/` e `sprite-bank/monsters/`.
  Entram automaticamente (o nome do arquivo vira o nome). Um `.json` de mesmo nome fixa a animação;
  veja `sprite-bank/README.md`. Vão junto no build/deploy.
- **Importação no navegador** — arraste vários arquivos na janela do banco. Ficam só neste
  navegador (IndexedDB).

Os sprites do Ragnarok Online não vêm no repositório: baixe-os você mesmo (ex.: Spriters Resource) e
adicione por uma das formas acima. GIFs animados funcionam direto; folhas PNG precisam ser uma faixa
horizontal de quadros do mesmo tamanho.

A animação lê uma **faixa horizontal de quadros**:

| Campo | Significado |
|---|---|
| Largura/Altura do quadro | tamanho de cada quadro em px |
| Nº de quadros | quantos quadros seguidos, da esquerda para a direita |
| Início X/Y | onde começa o primeiro quadro na folha |
| Quadros/seg | velocidade |
| Escala | ampliação (pixel art fica nítida) |
| Espelhar | inverte o lado para onde olha |

A pré-visualização mostra a folha inteira com a faixa usada destacada em amarelo. Folhas do
Spriters Resource costumam ter quadros de tamanhos irregulares; se a animação "tremer", recorte a
pose de espera (idle) numa faixa com quadros de tamanho igual (Aseprite, Piskel, GIMP).
`sprite-bank/monsters/slime-de-exemplo.svg` (+ `.json`) é um exemplo original de entrada do banco.

## Arquitetura

```
src/
  domain/      tipos e regras puras de Fabula Ultima
  store/       reducer puro + store mínimo (useSyncExternalStore), persistência e sync entre abas
  lib/         localStorage, IndexedDB de imagens, ids
  hooks/       resolução de imagens, popups de dano
  components/
    battle/    palco, unidades, sprite animado por CSS (steps()), painel estilo FF
    bank/      navegador, seletor e importação do banco
    gm/        biblioteca, encontros, controles do mestre, editor de sprite
    ui/        Button, Modal (<dialog>), Meter
  avatar/      personagens em camadas: catálogo por nome de arquivo, fatiamento, poses, canvas
  spriteBank/  banco de sprites: descoberta da pasta (import.meta.glob), banco local, estimativa de quadros
  views/       GMView (mestre) e PlayerScreen (telão)
```

- Estado único em um reducer puro, testado com Vitest.
- Componentes assinam só a fatia do estado que usam; unidades são `memo`.
- Animação de sprites 100% CSS — nenhum re-render por quadro.
- Persistência em `localStorage` com debounce; imagens no IndexedDB (sem limite de ~5 MB).
