# Leitor de texto dos comprovantes (print/foto)

Tesseract.js 5.1.1 (Apache 2.0), guardado no próprio app para ler print de comprovante no aparelho, sem mandar para ninguém e sem custo.

- `tesseract.min.js` e `worker.min.js`: tesseract.js 5.1.1 (npm `tesseract.js`, pasta `dist/`).
- `tesseract-core-lstm.wasm.js`: tesseract.js-core 5.1.1 (só LSTM, sem SIMD, funciona em qualquer celular).
- `por.traineddata`: português `4.0.0_best_int` (descompactado, para o servidor não mexer) (npm `@tesseract.js-data/por` 1.0.0).

Carregado só quando alguém anexa um print de comprovante (`lerImagem` em `js/telas.js`). Licenças nesta pasta.
