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
parte de fora: a página da missão (`/student/courses/[courseId]`), a barra roxa do player com as
bolinhas das fases e a tela de "Fase vencida!" com as descobertas. O pacote do curso cuida da fase
em si e deve seguir o mesmo padrão do "Ensine o robô":

1. **História de abertura (o "vídeo").** Três ou quatro falas curtas do Bipo, com legenda grande,
   botão para assistir (com voz), "Pular" e "Começar a fase". Nada de texto longo antes da atividade.
2. **Painel do Bipo à esquerda.** "Fase N de M", o título, a trilha Pergunte → Experimente → Descubra
   e o Bipo dizendo **uma** instrução, com o botão Ouvir.
3. **Palco no centro.** Uma atividade por vez; o aluno aprende fazendo, errando e testando.
4. **Barra de baixo.** O andamento ("Descobertas desta fase: 1 de 2") e o botão principal sempre no
   mesmo canto. Ele não some: fica apagado e explica o que falta.
5. **Erro não pune.** Bipo confuso e cor laranja, nunca vermelho; dica depois de errar.
6. **Fora do portal** (link direto, para testes), o próprio curso mostra o mapa das fases no topo e
   a tela de fase vencida. Dentro do portal, esconde o cabeçalho, porque a plataforma já mostra os dois.

Botões com pelo menos 52 px, textos curtos e o Bipo do componente oficial (`bipoSVG` neste pacote,
`Bipo` em `frontend/components/Bipo.tsx`).

## Ensine o robô

`teach-the-robot/index.html` é o protótipo original em um único arquivo, com o código interno em
português (fases `f1`–`f5`, descobertas `d1`–`d7`). A ponte com o portal está no bloco
"plataforma", que traduz esses nomes para os ids do manifesto. Aberto sozinho, fora do portal,
o arquivo funciona como antes (mapa próprio e `localStorage`). Ele será reescrito em inglês quando
o Bipo, o caderno e as descobertas forem extraídos para um motor compartilhado.
