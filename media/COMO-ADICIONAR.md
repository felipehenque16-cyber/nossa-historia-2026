# Como adicionar fotos e vídeos fixos

1. Envie os arquivos para esta pasta (`media/`).
2. Edite `memories.json` e adicione um objeto para cada arquivo:

```json
[
  {
    "date": "2026-01-13",
    "title": "Nosso dia especial",
    "caption": "Uma lembrança que queremos guardar.",
    "type": "image",
    "src": "./media/nome-da-foto.jpg"
  }
]
```

Para vídeo, use `"type": "video"` e um arquivo compatível, como MP4. Não publique imagens íntimas ou privadas: tudo nesta pasta ficará acessível publicamente.
