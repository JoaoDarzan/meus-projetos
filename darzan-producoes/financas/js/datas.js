/* Data que dá para digitar "dd/mm/aaaa" ou escolher no calendário (ícone ao lado), igual ao Finance Maker.
   Vale para os campos de data com data-dig (trabalhos). O input[type=date] continua sendo o campo de verdade. */
(function () {
  const so = s => String(s == null ? '' : s).replace(/\D/g, '');
  const fmt = v => { const d = so(v).slice(0, 8); return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  const iso = v => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v || ''); if (!m) return '';
    const dt = new Date(`${m[3]}-${m[2]}-${m[1]}T12:00:00`); return dt.getDate() === +m[1] && dt.getMonth() + 1 === +m[2] && +m[3] >= 1900 && +m[3] <= 2200 ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
  const br = v => /^\d{4}-\d{2}-\d{2}/.test(v || '') ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : '';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>';
  function montar(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    raiz.querySelectorAll('input[type=date][data-dig]:not([data-m])').forEach(n => {
      n.dataset.m = 'data';
      const caixa = document.createElement('span'); caixa.className = 'data-campo';
      const t = document.createElement('input'); t.type = 'text'; t.className = 'txt data-txt'; t.inputMode = 'numeric'; t.placeholder = 'dd/mm/aaaa'; t.maxLength = 10; t.autocomplete = 'off';
      t.setAttribute('aria-label', n.getAttribute('aria-label') || 'Data (dia/mês/ano)'); t.value = br(n.value);
      const ic = document.createElement('span'); ic.className = 'data-cal'; ic.innerHTML = CAL;
      n.parentNode.insertBefore(caixa, n); caixa.append(t, ic, n);
      n.tabIndex = -1; n.setAttribute('aria-hidden', 'true'); n.title = 'Escolher no calendário';
    });
  }
  window.DATAS = { montar, fmt, iso, br };
  document.addEventListener('input', e => { const i = e.target; if (!(i instanceof HTMLInputElement)) return;
    if (i.classList.contains('data-txt')) {
      const pos = i.selectionStart == null ? i.value.length : i.selectionStart, antes = so(i.value.slice(0, pos)).length, novo = fmt(i.value);
      if (novo !== i.value) { i.value = novo; let k = 0, c = 0; while (k < novo.length && c < antes) { if (/\d/.test(novo[k])) c++; k++; } try { i.setSelectionRange(k, k); } catch (er) { /* sem cursor */ } }
      const n = i.parentNode.querySelector('input[type=date]'), v = iso(i.value);
      if (n && n.value !== v) { n.value = v; n.dispatchEvent(new Event('change', { bubbles: true })); } /* pela metade = sem data */
    } else if (i.dataset.m === 'data') { const t = i.parentNode.querySelector('.data-txt'); if (t && iso(t.value) !== i.value) t.value = br(i.value); } });
  document.addEventListener('change', e => { const i = e.target; if (i instanceof HTMLInputElement && i.dataset.m === 'data') { const t = i.parentNode.querySelector('.data-txt'); if (t && iso(t.value) !== i.value) t.value = br(i.value); } });
  document.addEventListener('focusout', e => { const i = e.target; if (i instanceof HTMLInputElement && i.classList.contains('data-txt')) i.classList.toggle('invalida', !!i.value && !iso(i.value)); });
  document.addEventListener('click', e => { const n = e.target; if (n instanceof HTMLInputElement && n.dataset.m === 'data' && n.showPicker) try { n.showPicker(); } catch (er) { /* abre sozinho */ } });
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) montar(n.matches && n.matches('input') ? n.parentNode : n); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
