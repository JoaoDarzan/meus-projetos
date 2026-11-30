# Orçamentos em formato site

- `comum/`: visual (`orcamento.css`), montagem (`orcamento.js`) e fotos (`fotos/*.webp`) iguais para todos.
- `modelo/`: orçamento de exemplo. Para um novo: copiar `modelo/` para `<cliente>-<4 letras/números>/` e trocar só o bloco `window.ORCAMENTO` do `index.html`.
- Campos: cliente (só nome do casal), tipo, titulo, frase, data, ficha, validade, galeria, videos (nome no R2 ou link do YouTube), opcoes (nome, itens, brindes, valor, foto, selo, destaque), especial (brinde com prazo; some sozinho depois do prazo), reserva (%), condicoes, entrega, fotoFinal.
- Toda página tem `noindex`. Orçamento recusado ou velho: apagar a pasta.
