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

1. **História de abertura (o "vídeo").** Três ou quatro falas curtas dos personagens, com legenda
   grande, "Próximo", "Pular" e "Começar a fase". Sem áudio: tudo é lido na tela. Nada de texto
   longo antes da atividade.
2. **Painel da Lume à esquerda.** A Lume, a etiqueta "FASE N: título", as últimas falas (a Lume e o
   personagem do curso) e o botão Dica.
3. **Palco no centro.** Uma atividade por vez; o aluno aprende fazendo, errando e testando.
4. **Barra de baixo.** O andamento numa frase e o botão principal sempre no mesmo canto. Ele não
   some: fica apagado e diz o que falta.
5. **Erro não pune.** A Lume confusa e borda laranja, nunca vermelho; a dica aparece depois de errar.
6. **Descoberta é um cartão.** Quando o aluno descobre algo, um cartão pede "Guardar no caderno";
   só depois de guardar a aula avisa o portal.
7. **Fora do portal** (link direto, para testes), o próprio curso mostra a barra com as fases, o
   caderno, a tela inicial da missão e a tela de fase vencida. Dentro do portal, esconde a barra.

Visual: a camada de cursos do design system (`design-system/`, tokens `course-*`): verde-floresta,
amarelo, creme e Nunito; botões de pelo menos 52 px com degrau embaixo; a Lume nas poses de
`assets/lume-*.webp`.

## Guardiões da Floresta

`forest-guardians/` é a primeira missão (8 a 12 anos, 5 fases, uns 90 minutos). A trilha do parque
abre amanhã e a Jaci, guarda-parque, precisa saber por onde anda a onça Estrela com o filhote. As
câmeras tiraram 10 mil fotos numa noite; o aluno ensina a Lume a achar as onças, confere os erros
dela e, no fim, toma a decisão que ela não consegue tomar.

| Fase | Atividade | Descoberta |
|---|---|---|
| `the-call` | O chamado: separa as fotos em "é onça" e "não é onça" | `learns-from-examples` |
| `first-search` | A primeira busca: confere as respostas da Lume, que confunde um gato | `ai-makes-mistakes` |
| `black-jaguar` | A onça-preta: acha o filhote com a lanterna e revê os exemplos da fase 1 | `missing-examples` |
| `teach-again` | Ensinar de novo: marca os exageros da Lume, monta o álbum que ela estuda e testa até ela acertar tudo | `varied-examples` |
| `the-decision` | A decisão: resolve três pistas (pegada, tamanho, câmera no mapa), vê a certeza da Lume subir, fecha o trecho certo e batiza o filhote | `people-decide` |

Arquivos: `index.html`, `style.css`, `app.js` (sem build) e `assets/` (fotos das câmeras, a Lume e a
Jaci em WebP). A Estrela com o filhote, o gato, o cachorro, o tatu e a trilha com sombras são
ilustrações em 944×672; a foto noturna e a foto tremida da fase 5 saem da ilustração da Estrela.
As fotos da onça-pintada, da onça-preta, da capivara e do tamanduá ainda são pequenas (472×336):
troque por versões maiores quando houver.
