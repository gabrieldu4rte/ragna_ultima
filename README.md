# Ragna Ultima — Tela de Batalha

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

1. **Encontros** (esquerda): `+ Novo` abre o menu da cena — nome + cenário. **Editar cena** (inspetor)
   reabre o mesmo menu.
2. **Biblioteca** (esquerda): fichas de heróis e monstros. `+` adiciona ao encontro ativo, `✎` edita.
3. **Palco** (centro): clique numa unidade para selecioná-la.
4. **Inspetor** (direita): rodadas, PV inimigo visível; dano/cura de PV/PM/PI, status
   (Atordoado, Enfurecido, Envenenado, Abalado, Lento, Fraco), "já agiu" e "oculto" (emboscadas).
   Digite um valor e tecle **Enter** para aplicar dano em PV.
5. **Abrir telão dos jogadores** abre `#/telao` numa janela separada — compartilhe essa janela
   (Discord/OBS/projetor). Ela sincroniza automaticamente com o painel do mestre.

Regras de Fabula Ultima embutidas: **Crise** com PV ≤ metade, KO em 0 PV, PI apenas para heróis,
e inimigos repetidos recebem sufixo (Esporo A, Esporo B…).

### Telão em outro aparelho (Supabase)

Com as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` definidas (na Vercel e, para
desenvolvimento, em `.env.local`), o mestre controla de um aparelho e o telão roda em outro:

1. No painel do mestre (celular), o quadro **Telão** mostra o código da sala (ex.: `K7Q2-M9XP`) e o
   botão **Enviar link do telão**, que abre o menu de compartilhar do celular ou copia o link.
2. No tablet, abra o link, ou acesse `/#/telao` e digite o código. O tablet lembra a sala.
3. Cada mudança do mestre chega ao telão em tempo real. Se a conexão cair, o telão mostra um aviso,
   reconecta sozinho e busca o estado atual. **Nova sala** troca o código.

Só o encontro ativo vai para a nuvem (tabela `rooms`, uma linha por sala); fichas e encontros
continuam salvos no aparelho do mestre. Sem as variáveis, o telão sincroniza apenas com outra
aba/janela do mesmo navegador, como antes. O SQL da tabela:

```sql
create table public.rooms (id text primary key, state jsonb not null, updated_at timestamptz not null default now());
alter table public.rooms enable row level security;
create policy "ler salas" on public.rooms for select to anon using (true);
create policy "criar salas" on public.rooms for insert to anon with check (true);
create policy "atualizar salas" on public.rooms for update to anon using (true) with check (true);
alter publication supabase_realtime add table public.rooms;
```

Quem souber o código pode ver (e, tecnicamente, alterar) a sala. O plano gratuito do Supabase
pausa projetos após 7 dias sem uso; se o telão não conectar, reative o projeto no painel.

No celular, o painel do mestre mantém a cena fixa no topo; ao tocar numa unidade, a tela rola até
os controles dela.

### Telão no tablet (iPad)

O telão (`#/telao`) foi pensado para um iPad (tela 4:3). Em telas mais altas que 16:9, a cena ocupa a
largura toda e a janela de status vai para baixo dela, em vez de ficar sobre o chão. A cena encolhe
o necessário para a janela caber, conforme o número de heróis. Para tirar a barra do Safari, abra o
link da sala e use **Compartilhar → Adicionar à Tela de Início**: o atalho abre direto nessa sala, em
tela cheia. O botão ⛶ no topo também tenta a tela cheia.

## Personagens (classe + cabelo)

As folhas em `sprite-bank/classes/` são montadas em camadas:

- `... Classes (<Variante>) - <Classe>.png` → **corpo** da classe (ex.: `Classes (Male) - Knight.png`)
- `... Heads (<Família>) - <Cor>.png` → **cabeças**: cada linha é um penteado, cada arquivo uma cor

No editor de ficha, **Personagem (classe + cabelo)** permite escolher classe, conjunto de cabeças, cor e
penteado, com prévia das poses. Novas classes, cores ou conjuntos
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
cabeça 3 px à esquerda (mais 5 px no ataque).

No telão:
**⚔ Atacar** e **✦ Magia** (controles do combatente) tocam a animação; perder PV toca "dano";
PV 0 mostra o KO.

## Monstros

Os inimigos usam as folhas fixas de `sprite-bank/monsters/` (`... Enemies - <Nome>.png`). No editor de
ficha, com **Lado = Inimigo**, escolha o monstro na grade (com prévia das poses); uma ficha nova herda o
nome em português dele.

As folhas de monstro misturam rótulos, setas, efeitos e várias direções, então os quadros de cada pose
ficam listados em `sprite-bank/monsters/monsters.json` (só a direção de frente):

| Campo | Significado |
|---|---|
| `label` | nome exibido |
| `idle` | quadros da pose parada, em loop (`idleFps`) |
| `attack` | quadros do ataque, tocados uma vez (`attackFps`) |
| `hurt` / `dead` | quadro de dano / de KO |
| `x`, `y`, `w`, `h` | retângulo do quadro na folha |
| `ax`, `ay` | ponto de apoio (pés/base) na folha — todos os quadros são desenhados com ele no mesmo lugar |

Se um quadro "pular", ajuste o `ax`/`ay` dele. Para um monstro novo, coloque a folha na pasta e
adicione a entrada com o mesmo nome do arquivo. No KO o inimigo mostra o quadro de morte e depois se
dissolve no telão.

Os sprites do Ragnarok Online não vêm no repositório: os arquivos dessa pasta são seus e vão junto
no build/deploy.

## Cenários

Os cenários ficam em `sprite-bank/backgrounds/` (PNG, JPG ou WebP, em 16:9) e aparecem sozinhos no
menu da cena. Em `sprite-bank/backgrounds/backgrounds.json`, cada arquivo pode ter `label` (nome
exibido) e `floorTop`/`floorBottom`: a faixa do chão onde ficam os pés das unidades, em fração da
altura da imagem. Efeitos opcionais dão vida ao cenário: `lights` (luzes que tremulam, `flicker`, ou
fogos-fátuos que pulsam e flutuam, `wisp`, com posição, tamanho e cor) e `mists` (faixas de névoa que
derivam devagar). Tudo em CSS, atrás das unidades, e desligado com "reduzir movimento" do sistema.

A cena é sempre 16:9 e se ajusta à janela (com faixas pretas se sobrar espaço). Sprites, nomes e
janelas escalam com a altura da cena — 1 pixel de sprite = 1/450 da altura —, então a proporção é a
mesma no painel do mestre e no telão. Inimigos ficam à esquerda e heróis à direita, distribuídos do
fundo para a frente em zigue-zague (até 3 pistas), um pouco menores ao fundo.

## Arquitetura

```
src/
  domain/      tipos e regras puras de Fabula Ultima
  store/       reducer puro + store mínimo (useSyncExternalStore), persistência e sync entre abas
  sync/        sala na nuvem (Supabase): código, envio pelo mestre, escuta em tempo real pelo telão
  lib/         localStorage, ids, relógio de animação
  hooks/       resolução de imagens, poses, popups de dano
  components/
    battle/    palco, unidades, painel estilo FF
    gm/        biblioteca, encontros, controles do mestre, editores de personagem e monstro
    ui/        Button, Modal (<dialog>), Meter
  avatar/      personagens em camadas: catálogo por nome de arquivo, fatiamento, poses, canvas
  scene/       cenários (pasta + backgrounds.json) e formação das unidades no chão
  monster/     monstros: catálogo (folhas + monsters.json), canvas com ponto de apoio fixo
  views/       GMView (mestre) e PlayerScreen (telão)
```

- Estado único em um reducer puro, testado com Vitest.
- Componentes assinam só a fatia do estado que usam; unidades são `memo`.
- Animações em canvas com um único relógio compartilhado — nenhum re-render do React por quadro.
- Persistência em `localStorage` com debounce.
