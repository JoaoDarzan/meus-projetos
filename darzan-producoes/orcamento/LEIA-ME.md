# Orçamentos em formato site

- `comum/`: visual (`orcamento.css`), montagem (`orcamento.js`) e fotos (`fotos/*.webp`) iguais para todos.
- `modelo/`: orçamento de exemplo. Para um novo: copiar `modelo/` para `<cliente>-<4 letras/números>/` e trocar só o bloco `window.ORCAMENTO` do `index.html`.
- Visual (v2, 30/11/2026, pedido do João): branco + preto, letras Inter/Inter Tight com itálico Instrument Serif, vídeos do site em destaque (palco + verticais/depoimentos), fotos do João em "Quem vai filmar". Não é o visual escuro com dourado do site antigo.
- Campos: cliente (só nome do casal), tipo, titulo, frase, data, ficha, validade, galeria, chamada, texto, videos e verticais (nome no R2 sem -720.mp4, ou link do YouTube), quem (texto, fatos, fotos), opcoes (nome, itens, brindes, valor, foto, selo, destaque), especial (brinde com prazo; some sozinho depois do prazo), reserva (%), condicoes, entrega, fotoFinal.
- Toda página tem `noindex`. Orçamento recusado ou velho: apagar a pasta.
