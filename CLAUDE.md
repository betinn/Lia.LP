# Media kit da Julia Gold

Revista digital de uma página só. Sem build e sem dependências: tudo está em `docs/index.html` (HTML, CSS e JS juntos). O GitHub Pages serve a pasta `docs/` da branch `main` no domínio `juliagoldmk.com` (arquivo `docs/CNAME`). Fotos e vídeos ficam em `docs/assets/`.

O repositório é público: nada de dados pessoais, contas, links privados ou caminhos da máquina aqui.

## Como a revista funciona

- **Tela larga (≥ 860px):** página dupla. São 11 folhas (`.leaf`, `id="leaf1"`…`leaf11`), cada uma com frente (`.pg.fr`) e verso (`.pg.bk`). O JS procura as folhas pelo `id`; sem ele as páginas não viram.
- **Tela estreita (< 860px):** uma página por vez, 22 páginas (`pg1`…`pg22`).
- As duas viradas são de papel mole, em 2D: a página é recortada com `clip-path` ao longo do vinco e o verso é espelhado sobre ele. Na tela larga, o verso mostra o conteúdo real da página de trás.
- As pontas rosas (`.dog`) são criadas pelo JS dentro de cada página, para virarem junto com o papel.

## Armadilhas já encontradas

- **Nada de 3D na página dupla.** As folhas ficam planas o tempo todo. Com `preserve-3d`, ou trocando de modo no início da virada, o Chrome do Galaxy Tab piscava e mostrava a página de trás.
- As páginas das folhas ao redor da aberta (classe `nx`) ficam com camada própria (`will-change`). Isso evita o pisca ao arrastar no tablet.
- Esses bugs de tablet não aparecem no computador nem no simulador do Chrome. A confirmação é sempre no aparelho, com o site já publicado.
- Durante a virada, um segundo toque (palma, outro dedo) é ignorado.
- Arrastar com o mouse não vira a página; no computador vira por clique na ponta rosa ou nas setas.

## Testes

Precisa do Node e do Chrome instalado (caminho em `CHROME`, se não for o padrão do Windows).

```
cd tools && npm install && cd ..
node tools/test/turn.cjs
git show HEAD:docs/index.html > docs/before.html
node tools/test/compare.cjs before.html
rm docs/before.html
```

`turn.cjs` vira páginas com toque na largura de tablet e imprime onde cada passo parou. `compare.cjs` compara pixel a pixel todas as páginas paradas entre a versão anterior e a atual: use antes de publicar qualquer mudança visual.

## Artifact de design

Existe um artifact de design no claude.ai com a mesma revista, que precisa ficar em sincronia com o site. O site é a fonte. Para levar uma mudança do site para o artifact:

1. Baixe o `project/Revista.dc.html` atual do artifact.
2. Se a mudança for no JS, repita a mesma mudança em `tools/artifact/logic.js` (a mesma lógica, escrita como componente).
3. Rode `python tools/artifact/build.py <Revista.dc.html baixado> <saída> tools/artifact/logic.js` a partir da raiz.
4. Confira a diferença e envie a saída como `project/Revista.dc.html`.

O build para se os textos ou as imagens das páginas forem diferentes entre site e artifact. Nesse caso, traga primeiro as mudanças de conteúdo do artifact para o site:

1. Baixe para `docs/assets/` as fotos e vídeos novos do artifact, com o nome `<id>.<ext>` (o id é o do `/_blob/<id>`).
2. Rode `python tools/artifact/to_site.py <Revista.dc.html baixado>` a partir da raiz. Ele troca o `<style>` e as páginas do site; o script do site não muda.
3. Confira: rodar o `build.py` com o mesmo arquivo baixado deve gerar um arquivo idêntico a ele.
