# Banco de sprites do projeto

Coloque aqui as imagens que você baixou:

- `classes/` → aparecem como **Classes** (viram heróis)
- `monsters/` → aparecem como **Monstros** (viram inimigos)

Formatos: PNG, GIF (animado) ou WebP. O nome do arquivo vira o nome no banco:
`lord_knight.png` → "Lord Knight".

## Ajuste da animação (opcional)

Crie um `.json` com o mesmo nome da imagem para fixar a animação:

```json
{ "name": "Poring", "frameWidth": 40, "frameHeight": 40, "frameCount": 4, "fps": 6, "offsetX": 0, "offsetY": 0, "scale": 2, "flip": false }
```

Sem o JSON, o app estima: GIF = animação do próprio GIF; imagem bem mais larga que alta =
faixa de quadros quadrados; demais = quadro único.

> Atenção: os arquivos desta pasta vão junto no build. Se fizer deploy público na Vercel,
> eles ficam acessíveis a quem tiver o link.
