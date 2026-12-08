# CuriosIA

Escola online que ensina IA para crianças e adolescentes de 8 a 17 anos. O sistema tem duas camadas:

- **Institucional:** site, login e áreas de responsáveis, professores e admin. Sóbrio e confiante, falando com adultos.
- **Cursos:** aulas e área do aluno. Coloridos, com a Lume e os personagens de cada missão.

O site segue a clareza de sites educacionais como o code.org: hero em gradiente violeta, fotos reais recortadas de crianças e professores, títulos grandes em peso médio e muito branco.

## Princípios

1. **Adulto no site, criança no curso.** O site e os painéis não usam mascote, emoji nem cores de brinquedo. A Lume aparece só dentro dos cursos e na área do aluno.
2. **Uma ação principal por bloco.** Um botão `violet` (ou branco sobre o hero); o resto é secundário, link sublinhado com seta ou botão de contorno.
3. **Fatos, não promessas.** Números e afirmações só quando são verdadeiros: duração das aulas, o que guardamos de dados, o que não fazemos.
4. **Acessível.** Texto com contraste de no mínimo 4.5:1, alvos de no mínimo 44px, todo ícone com texto ao lado.

## Voz

- Frases curtas e declarativas: "Seu filho já usa IA. Ele também deveria entendê-la."
- Para adultos: direto, concreto, sem jargão técnico sem explicação.
- Para crianças, dentro dos cursos: "você", tom de colega curioso, erro vira pista.
- **IA** sempre em maiúsculas. Sem emoji.

## Logo

Só o nome: **Curios** seguido de **IA** numa caixa de cantos de 6px. Sobre fundo claro: texto `navy` e caixa `violet` com letras brancas. Sobre fundo escuro: texto branco e caixa branca com letras `violet-deep`. A versão com a cabeça da Lume ao lado é só para a área do aluno.

## Cores

- **Institucional:** `violet` para ação; `navy` para títulos e barras; `violet-deep` até `violet-mid` no gradiente do hero; `night` no rodapé; `paper` e `lavender-soft` nos fundos.
- **Acentos:** `blue`, `green`, `pink` e `orange` só em ícones quadrados de pilar, faixas de seção e fundos de fotos recortadas. Um acento por bloco.
- **Novidade:** faixa `band` com texto `navy` logo abaixo do hero.
- **Cursos:** os tokens `course-*` ficam restritos às aulas e à área do aluno.

## Tipografia

- Títulos: **Space Grotesk** 500. Números de destaque em 700.
- Texto e botões: **Figtree** 400 a 700. Rótulos em caixa alta, 14px, 700.
- Dentro dos cursos: **Nunito** 900 em títulos e botões grandes.
- As três vêm do Google Fonts.

## Componentes

- **Botões:** raio `radius-sm`, 48px de altura, texto 16px 700 seguido de uma seta (chevron). Primário `violet`; no hero, branco ou preto.
- **Link de ação:** texto 700 sublinhado com seta, em `ink`.
- **Cartão de curso:** imagem escura no topo; etiqueta de idade em azul claro; título h3; descrição; "Tópicos:"; divisória; duração com relógio à esquerda e link à direita.
- **Pilar:** ícone branco num quadrado colorido de 44px e raio 10px, título h3, texto e link.
- **Número de destaque:** `stat` em `violet`, rótulo em caixa alta e frase curta, separados por uma linha vertical `line`.
- **Barra das áreas logadas:** `navy`, logo branco, etiqueta da área e menu.

## Fotos

Fotos reais de crianças e professores, recortadas do fundo e colocadas sobre um bloco de cor (`blue`, `pink`, `green`, `orange` ou o violeta do hero), com cantos `radius-lg`. Sempre com autorização de imagem. Sem fotos de banco com pose forçada. Enquanto não existem, use um espaço reservado com a descrição da foto.

## Onde está

- Design system navegável: https://claude.ai/artifact/CLnvyWBEYTXeaPyJdgFaP2
- Telas do sistema 2.0 (site, aluno, responsáveis, professores, admin): https://claude.ai/artifact/VHi1VwHpD4rVwNNviYVrZ6
- `tokens.json` é a fonte das cores, fontes, espaços e raios. O frontend usa os mesmos valores em `frontend/app/globals.css`.
