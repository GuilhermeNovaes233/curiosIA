# Cursos

Cada curso é uma pasta com um `curso.json` (o manifesto, tipado em `packages/contratos`)
e o pacote estático que roda no navegador.

```
cursos/<id>/curso.json
cursos/<id>/index.html (+ js, imagens)
```

Publicação: os arquivos vão para o bucket de cursos em `s3://<bucket>/<id>/<versao>/`, e a
plataforma abre `https://<cloudfront>/<id>/<versao>/index.html` num iframe isolado.
Uma versão publicada nunca é sobrescrita: correções ganham uma versão nova.

`ensine-o-robo/index.html` é o protótipo original em um único arquivo. O próximo passo é
extrair o Bipo, o caderno e as descobertas para um motor compartilhado e ligar a aula à
plataforma pelas mensagens definidas em `packages/contratos`.
