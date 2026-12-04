/* As tabelas do app no Supabase. Cada uma é uma "aba" com cabeçalho e uma linha por registro.
   [nome que o app usa, coluna no Supabase, tipo]. Daqui sai também o SQL (financas-app/ferramentas/gerar_sql.js). */
(function (raiz) {
  const T = {
    EXTRATO: { tabela: 'extrato', prefixo: 'L', colunas: [
      ['DATA', 'data', 'date'], ['BANCO', 'banco', 'text'], ['DESCRIÇÃO', 'descricao', 'text'], ['GRUPO', 'grupo', 'text'], ['TIPO', 'tipo', 'text'],
      ['VALOR', 'valor', 'numeric'], ['CATEGORIA', 'categoria', 'text'], ['SUB-CATEGORIA', 'subcategoria', 'text'], ['STATUS', 'status', 'text'],
      ['PARCELA', 'parcela', 'text'], ['OBS', 'obs', 'text']] },
    CONTAS: { tabela: 'contas', prefixo: 'C', colunas: [
      ['BANCO', 'banco', 'text'], ['CONTA', 'conta', 'text'], ['SALDO CONFERIDO', 'saldo_conferido', 'numeric'], ['DATA DA CONFERÊNCIA', 'data_da_conferencia', 'date'],
      ['PARA QUÊ', 'para_que', 'text'], ['OBS', 'obs', 'text']] },
    CARTOES: { tabela: 'cartoes', prefixo: 'K', colunas: [
      ['CARTÃO', 'cartao', 'text'], ['LIMITE', 'limite', 'numeric'], ['FECHA DIA', 'fecha_dia', 'numeric'], ['VENCE DIA', 'vence_dia', 'numeric'],
      ['PAGA PELA CONTA', 'paga_pela_conta', 'text'], ['OBS', 'obs', 'text']] },
    PARCELADOS: { tabela: 'parcelados', prefixo: 'P', colunas: [
      ['DATA DA COMPRA', 'data_da_compra', 'date'], ['DESCRIÇÃO', 'descricao', 'text'], ['CARTÃO', 'cartao', 'text'], ['VALOR TOTAL', 'valor_total', 'numeric'],
      ['PARCELAS', 'parcelas', 'numeric'], ['VALOR DA PARCELA', 'valor_da_parcela', 'numeric'], ['1ª PARCELA', 'primeira_parcela', 'text'],
      ['CATEGORIA', 'categoria', 'text'], ['SUB-CATEGORIA', 'subcategoria', 'text']] },
    FIXAS: { tabela: 'fixas', prefixo: 'F', colunas: [
      ['DESCRIÇÃO', 'descricao', 'text'], ['VALOR', 'valor', 'numeric'], ['DIA', 'dia', 'numeric'], ['BANCO', 'banco', 'text'], ['TIPO', 'tipo', 'text'],
      ['GRUPO', 'grupo', 'text'], ['CATEGORIA', 'categoria', 'text'], ['SUB-CATEGORIA', 'subcategoria', 'text'], ['ATIVA', 'ativa', 'text'], ['OBS', 'obs', 'text']] },
    EQUIPAMENTOS: { tabela: 'equipamentos', prefixo: 'E', colunas: [
      ['NOME', 'nome', 'text'], ['TIPO', 'tipo', 'text'], ['VALOR', 'valor', 'numeric'], ['DATA DA COMPRA', 'data_da_compra', 'date'], ['COMO PAGOU', 'como_pagou', 'text'],
      ['ESTADO', 'estado', 'text'], ['Nº DE SÉRIE', 'numero_de_serie', 'text'], ['OBS', 'obs', 'text'], ['FOTO', 'foto', 'text']] },
    TRABALHOS: { tabela: 'trabalhos', prefixo: 'J', colunas: [
      ['CLIENTE', 'cliente', 'text'], ['TIPO DE EVENTO', 'tipo_de_evento', 'text'], ['DATA DO EVENTO', 'data_do_evento', 'date'], ['LOCAL', 'local', 'text'],
      ['O QUE FOI FECHADO', 'o_que_foi_fechado', 'text'], ['VALOR TOTAL', 'valor_total', 'numeric'], ['ENTREGA', 'entrega', 'date'], ['ETAPA', 'etapa', 'text'],
      ['TELEFONE', 'telefone', 'text'], ['CONTRATO', 'contrato', 'text'], ['OBS', 'obs', 'text'],
      /* briefing do orçamento; vídeos a entregar, um por linha ("[x] teaser" = pronto); parcela que o cliente paga todo mês */
      ['BRIEFING', 'briefing', 'text'], ['ENTREGAS', 'entregas', 'text'], ['PARCELA MENSAL', 'parcela_mensal', 'numeric'], ['DIA DA PARCELA', 'dia_da_parcela', 'numeric'],
      /* vendas (CRM), em JSON: de onde veio, último contato, quando entrou/mandou orçamento/fechou/perdeu, motivo e o orçamento (itens, condições, validade) */
      ['CRM', 'crm', 'text']] },
    /* comprovantes, contratos e orçamentos dos trabalhos. O arquivo (conteudo) não vem junto com o resto:
       é pesado, então o app só busca quando você abre o anexo */
    ANEXOS: { tabela: 'anexos', prefixo: 'X', opcional: true, extras: [['conteudo', 'text']], colunas: [
      ['TRABALHO', 'trabalho', 'text'], ['LANÇAMENTO', 'lancamento', 'text'], ['NOME', 'nome', 'text'], ['TIPO', 'tipo', 'text'], ['DATA', 'data', 'date'],
      ['VALOR', 'valor', 'numeric'], ['ARQUIVO', 'arquivo', 'text'], ['TAMANHO', 'tamanho', 'numeric'],
      /* foto pequena (JPEG até 360 px) da foto ou da 1ª página do PDF, para a lista mostrar sem baixar o arquivo */
      ['MINIATURA', 'miniatura', 'text']] },
    /* calendário dos dias trabalhados (JPL SOM, Darzan, outros). PAGAMENTO = id do lançamento do extrato que pagou o dia:
       um Pix pode pagar vários dias (o valor de cada dia fica em VALOR) */
    DIAS: { tabela: 'dias', prefixo: 'W', opcional: true, colunas: [
      ['DATA', 'data', 'date'], ['EMPRESA', 'empresa', 'text'], ['O QUE FOI', 'descricao', 'text'], ['VALOR', 'valor', 'numeric'],
      ['PAGAMENTO', 'pagamento', 'text'], ['OBS', 'obs', 'text']] },
    /* cada holerite inteiro (todos os itens, totais e bases), para abrir detalhado no Meu trabalho; o dinheiro em si fica no EXTRATO (LCLT-…) */
    HOLERITES: { tabela: 'holerites', prefixo: 'H', opcional: true, colunas: [
      ['COMPETÊNCIA', 'competencia', 'text'], ['EMPRESA', 'empresa', 'text'], ['PAGAMENTO', 'pagamento', 'date'], ['BANCO', 'banco', 'text'],
      ['LÍQUIDO', 'liquido', 'numeric'], ['DADOS', 'dados', 'text']] },
    /* foto de todo dia do saldo de cada conta e caixinha (o robô do Open Finance grava uma por conta por dia):
       daqui sai quanto rendeu ontem, no mês e a comparação com o mês passado */
    SALDOS: { tabela: 'saldos', prefixo: 'Z', opcional: true, colunas: [
      ['DATA', 'data', 'date'], ['BANCO', 'banco', 'text'], ['CONTA', 'conta', 'text'], ['SALDO', 'saldo', 'numeric'], ['OBS', 'obs', 'text']] },
    TAREFAS: { tabela: 'tarefas', prefixo: 'T', colunas: [
      ['TAREFA', 'tarefa', 'text'], ['DATA', 'data', 'date'], ['VALOR', 'valor', 'numeric'], ['TIPO', 'tipo', 'text'], ['FEITA', 'feita', 'boolean'], ['OBS', 'obs', 'text']] },
    METAS: { tabela: 'metas', prefixo: 'M', colunas: [
      ['META', 'meta', 'text'], ['VALOR ALVO', 'valor_alvo', 'numeric'], ['JÁ GUARDADO', 'ja_guardado', 'numeric'], ['ONDE ESTÁ', 'onde_esta', 'text'],
      ['PRAZO', 'prazo', 'date'], ['OBS', 'obs', 'text']] },
    CATEGORIAS: { tabela: 'categorias', prefixo: 'G', colunas: [
      ['CATEGORIA', 'categoria', 'text'], ['SUB-CATEGORIA', 'subcategoria', 'text'], ['GRUPO', 'grupo', 'text']] },
    /* agenda de avisos que o app monta; o GitHub (avisos.yml) manda para o celular no dia (e marca ENVIADO) */
    AVISOS: { tabela: 'avisos', prefixo: 'V', opcional: true, colunas: [
      ['QUANDO', 'quando', 'date'], ['TITULO', 'titulo', 'text'], ['CORPO', 'corpo', 'text'], ['TIPO', 'tipo', 'text'], ['ENVIADO', 'enviado', 'text']] },
    /* aparelhos que recebem avisos (o "endereço" de cada celular) */
    APARELHOS: { tabela: 'aparelhos', prefixo: 'D', opcional: true, colunas: [
      ['NOME', 'nome', 'text'], ['ENDPOINT', 'endpoint', 'text'], ['P256DH', 'p256dh', 'text'], ['AUTH', 'auth', 'text']] },
  };
  /* registro do app ({'DESCRIÇÃO': ...}) ⇄ linha do Supabase ({descricao: ...}) */
  const vazio = v => v === '' || v === null || v === undefined;
  /* colunas que o Supabase ainda não tem (falta rodar a atualização do SQL): o app não manda, para não dar erro */
  const falta = {};
  function paraNuvem(aba, reg) {
    const out = { id: reg.ID };
    T[aba].colunas.forEach(([nome, col, tipo]) => {
      if (!(nome in reg) || (falta[aba] && falta[aba].has(col))) return;
      let v = reg[nome];
      if (tipo === 'numeric') v = vazio(v) ? null : (typeof v === 'number' ? v : (isFinite(+String(v).replace(',', '.')) ? +String(v).replace(',', '.') : null));
      else if (tipo === 'date') v = vazio(v) ? null : String(v).slice(0, 10);
      else if (tipo === 'boolean') v = v === true || String(v).toUpperCase() === 'TRUE';
      else v = vazio(v) ? null : String(v);
      out[col] = v;
    });
    return out;
  }
  function doNuvem(aba, linha) {
    const reg = { ID: linha.id };
    T[aba].colunas.forEach(([nome, col, tipo]) => { const v = linha[col]; reg[nome] = v === null || v === undefined ? (tipo === 'boolean' ? false : '') : v; });
    return reg;
  }
  raiz.TABELAS = T;
  raiz.TAB = { paraNuvem, doNuvem, falta };
})(typeof window !== 'undefined' ? window : globalThis);
