# Cursos

Cada curso é uma pasta com um `course.json` (o manifesto, tipado como `CourseManifest` em
`packages/contracts`) e o pacote estático que roda no navegador.

```
courses/<id>/course.json
courses/<id>/index.html (+ js, imagens)
```

O código e os identificadores ficam em inglês; títulos e textos que o aluno lê ficam em português.
O manifesto é a fonte da verdade: o frontend monta o mapa com ele e a API confere cada progresso
contra ele (ids de aula e de descoberta).

## Publicação e versões

O deploy (`.github/workflows/deploy-courses.yml`) envia cada curso para
`s3://<bucket>/<id>/<version>/`, e o portal abre `<COURSES_URL>/<id>/<version>/index.html` num
iframe isolado. **Uma versão publicada nunca é sobrescrita**: para publicar uma mudança, aumente
`version` no `course.json`. O CI falha se os arquivos de um curso mudarem sem versão nova.

## Como a aula conversa com o portal

Dentro do portal, a aula é aberta com `#lesson=<id da aula>` e troca mensagens por `postMessage`
(`LessonMessage` e `HostMessage` em `packages/contracts`):

| Quem envia | Mensagem | Quando |
|---|---|---|
| aula → portal | `ready` (curso, versão, aula) | ao carregar; repetida a cada 0,5 s até o portal responder |
| portal → aula | `start` (descobertas que o aluno já tem) | resposta ao `ready` |
| aula → portal | `discovery` (aula, descoberta) | o aluno guarda uma descoberta no caderno |
| aula → portal | `completed` (aula) | o aluno conclui a aula pela primeira vez |
| aula → portal | `save` (estado) | opcional: estado para retomar depois (até 32 KB) |

Regras:

- O portal só aceita mensagens da origem dos cursos e a API confere cada id contra o manifesto.
- A aula só aceita o `start` vindo da janela que a contém, e depois dele envia mensagens só para
  a origem dessa janela.
- Dentro do portal, a aula não usa `localStorage`: computadores de escola são compartilhados, e o
  progresso de um aluno não pode aparecer para outro. O portal é a fonte da verdade.
- Dentro do portal, a aula mostra só a lição pedida; o mapa e o "próxima aula" são do portal.

## Formato missão (vale para todos os cursos)

Todo curso é uma **missão** e cada aula é uma **fase**, jogadas em ordem. A plataforma já cuida da
parte de fora: a página da missão (`/student/courses/[courseId]`), a barra verde do player com as
bolinhas das fases e a tela de "Fase vencida!" com as descobertas. O pacote do curso cuida da fase
em si e segue o mesmo padrão dos Guardiões da Floresta:

1. **Abertura em uma ou duas cenas.** Um balão por vez, com até 20 palavras, e um botão que diz o
   que vem depois. A primeira fase pode começar com um vídeo curto, sempre com legenda e com o
   botão de pular. Fora ele, não há áudio: tudo é lido na tela.
2. **Painel da Lume à esquerda.** A Lume com a expressão do momento, a etiqueta "Fase N: título", a
   barra de Certeza e as últimas falas (a Lume e o personagem do curso).
3. **Palco no centro.** Uma atividade por vez, inteira na tela; o aluno arrasta ou toca, testa e vê
   o resultado na hora.
4. **Barra de baixo.** O andamento numa frase e o botão principal sempre no mesmo canto.
5. **Erro não pune.** Vira pista: a Lume fica confusa, a borda é laranja, nunca vermelha, e alguém
   diz onde olhar.
6. **A fase termina numa prova.** A Lume responde sobre uma foto que ela nunca viu, com o antes e o
   depois lado a lado e o que o aluno ensinou. Ao sair dessa cena, a aula avisa a descoberta e a
   conclusão ao portal.
7. **Fora do portal** (link direto, para testes), o próprio curso mostra a barra com as fases, o
   diário e a tela inicial da missão. Dentro do portal, esconde a barra.

Visual: a camada de cursos do design system (`design-system/`, tokens `course-*`): verde-floresta,
amarelo, creme e Nunito; botões de pelo menos 52 px com degrau embaixo; a Lume com o rosto
desenhado no visor (`lumeBody` em `ui.js`), sem uma imagem por expressão.

## Guardiões da Floresta

`forest-guardians/` é a primeira missão (8 a 10 anos, 6 fases, uns 30 minutos). A onça Estrela e o
filhote Sombra passeiam por trilhas diferentes quando chega uma névoa suave. O aluno é o Mestre-Guia
e treina a Lume, uma robô recém-ligada, para reconhecer os dois, com a ajuda da Jaci, a guarda
florestal. Nenhum animal corre perigo na história.

| Fase | Atividade | Descoberta |
|---|---|---|
| `confused-armadillo` | O Alerta do Tatu Confuso: monta o álbum da onça, corrige o rótulo do tatu e marca as pistas | `labels-teach` |
| `misty-mystery` | Mistério na Neblina: separa fotos boas e borradas e mistura sol, sombra e garoa no treino | `mix-the-weather` |
| `shadow-riddle` | O Enigma das Sombras: marca orelhas, focinho e rabo de um vulto e acha o contorno | `shape-beats-color` |
| `ghost-log` | A Pegadinha do Tronco Fantasma: descobre o tronco repetido no álbum e troca as fotos | `watch-the-background` |
| `courage-button` | O Botão de Coragem: ajusta o limite de confiança e manda as fotos difíceis para a Jaci | `saying-i-dont-know` |
| `clearing-reunion` | O Reencontro na Clareira: aprova, corrige ou manda para revisão seis registros | `people-review` |

Arquivos (módulos ES, sem build):

- `phases.js`: as fases, com as falas, as cenas, as atividades e a prova de cada uma.
- `app.js`: a casca: telas, progresso, sementes, diário, crachá, arrastar e a conversa com o portal.
- `ui.js`: as peças de desenho: a Lume, as fotos, as cenas, as lupas.
- `brain.js`: os modelos pequenos que rodam no navegador. As respostas e as certezas da Lume depois
  do treino saem deles; as dos erros combinados com a história são fixas.
- `assets/`: personagens recortados (`jaguar*`, `cub*`, `jaci-*`, bichos) e lugares (`scene-*` para as
  cenas, `bg-*` para as fotos). Cada foto do curso é montada em CSS: lugar, animal e tempo.
- `video/`: a abertura da primeira fase, em que a Jaci se apresenta e apresenta a Lume (29 s, com a
  legenda em `OPENING`, no `phases.js`). Se o arquivo não abrir, a fase segue sem ele.
- `course.json`: ao mudar `version`, mude também `VERSION` em `app.js`.

Para revisar o curso com todas as fases abertas, fora do portal, ponha `data-review` no `<body>` do
`index.html`.
