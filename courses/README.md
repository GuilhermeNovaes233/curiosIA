# Cursos

Cada curso é uma pasta com um `course.json` (o manifesto, tipado como `CourseManifest` em
`packages/contracts`) e o pacote estático que roda no navegador.

```
courses/<id>/course.json
courses/<id>/index.html (+ js, imagens)
```

O código e os identificadores ficam em inglês; títulos e textos que o aluno lê ficam em português.

Publicação: os arquivos vão para o bucket de cursos em `s3://<bucket>/<id>/<version>/`, e a
plataforma abre `https://<cloudfront>/<id>/<version>/index.html` num iframe isolado.
Uma versão publicada nunca é sobrescrita: correções ganham uma versão nova.

`teach-the-robot/index.html` é o protótipo original em um único arquivo, ainda com o código
interno em português. Ele será reescrito em inglês quando o Bipo, o caderno e as descobertas
forem extraídos para o motor compartilhado e a aula for ligada à plataforma pelas mensagens
definidas em `packages/contracts` (`LessonMessage` e `HostMessage`).
