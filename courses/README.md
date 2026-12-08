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
   grande, "Ouvir", "Pular" e "Começar a fase". Nada de texto longo antes da atividade.
2. **Painel da Lume à esquerda.** A Lume, a etiqueta "FASE N: título", as últimas falas (a Lume e o
   personagem do curso) e os botões Ouvir e Dica.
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

`forest-guardians/` é a primeira missão (8 a 12 anos, 5 fases, uns 95 minutos). As câmeras
escondidas num parque tiraram 10 mil fotos; o aluno ensina a Lume a achar as onças, com a ajuda da
Jaci, guarda-parque.

| Fase | Atividade | Descobertas |
|---|---|---|
| `find-the-jaguar` | marca fotos, testa a Lume, ensina mais exemplos | `learns-from-examples`, `more-examples` |
| `messy-photos` | joga fora as fotos borradas, escuras ou tampadas | `garbage-in-garbage-out` |
| `black-jaguar` | prevê o erro da Lume com a onça-preta e ensina exemplos variados | `bias`, `diversity` |
| `cushion-jaguar` | a almofada com estampa engana a Lume; escolhe o exemplo que corrige | `similar-not-understanding` |
| `your-detector` | monta o detector e decide a foto em dúvida com a Jaci | `train-test-improve`, `people-and-ai` |

Arquivos: `index.html`, `style.css`, `app.js` (sem build) e `assets/` (fotos das câmeras, a Lume e a
Jaci em WebP). As fotos dos bichos são ilustrações provisórias, ampliadas de imagens pequenas: troque
por versões maiores quando houver.
