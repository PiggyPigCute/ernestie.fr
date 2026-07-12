const PAGE_SIZE = 50;
const CSV_PATH = 'dico.csv';

let entries = [];
let visibleCount = PAGE_SIZE;
let scope = 'all';
let sortField = 'fr';
let activeLetter = null;

const els = {
  search: document.getElementById('searchInput'),
  results: document.getElementById('results'),
  loadMore: document.getElementById('loadMoreBtn'),
  totalCount: document.getElementById('totalCount'),
  filteredCount: document.getElementById('filteredCount'),
  scopeToggle: document.getElementById('scopeToggle'),
  refreshBtn: document.getElementById('refreshBtn'),
};

function normalize(str){
  return (str || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
}

function pickField(row, candidates){
  const keys = Object.keys(row);
  for(const cand of candidates){
    const key = keys.find(k => normalize(k) === normalize(cand));
    if(key) return (row[key] || '').toString().trim();
  }
  return '';
}

function rowsToEntries(rows){
  return rows
    .map(row => ({
      fr: pickField(row, ['Francais','Français']),
      ens: pickField(row, ['Ernestien']),
      desc: pickField(row, ['Etymologie','Étymologie']),
    }))
    .filter(e => e.fr && e.ens);
}

async function loadCsv(){
  els.results.innerHTML = `<div class="loading">Chargement...</div>`;
  try{
    const res = await fetch(CSV_PATH, {cache:'no-store'});
    if(!res.ok) throw new Error('fichier introuvable');
    const text = await res.text();
    const parsed = Papa.parse(text, {header:true, skipEmptyLines:true});
    entries = rowsToEntries(parsed.data);
    els.search.disabled = false;
    render();
  }catch(err){
    els.search.disabled = true;
    els.results.innerHTML = `
      <div class="dico-introuvable">
        Dico introuvable
      </div>`;
  }
}

function getFiltered(){
  const q = normalize(els.search.value.trim());
  let list = entries;

  if (q) {
    if (scope==='fr') {
      return list
        .filter(e => normalize(e.fr).includes(q))
        .sort((a,b) => a.fr.length - b.fr.length);
    } else if (scope==='ens') {
      return list
        .filter(e => normalize(e.ens).includes(q))
        .sort((a,b) => a.ens.length - b.ens.length);
    } else if (scope==='desc') {
      return list
        .filter(e => normalize(e.desc).includes(q))
        .sort((a,b) => a.desc.length - b.desc.length);
    } else {
      const frMatches = list
        .filter(e => normalize(e.fr).includes(q))
        .map(e => ({element:e, lenght:e.fr.length}));
      const ensMatches = list
        .filter(e => normalize(e.ens).includes(q))
        .map(e => ({element:e, lenght:e.ens.length }));
      const visited = new Set();
      const frEnsMatches = [...frMatches, ...ensMatches]
        .sort((a,b) => a.lenght - b.lenght)
        .map(a => a.element)
        .filter(e => {
          if (visited.has(e.fr)) return false;
          visited.add(e.fr);
          return true
        });
      const descMatches = list
        .filter(e => normalize(e.desc).includes(q) && !visited.has(e.fr))
        .sort((a,b) => a.desc.length - b.desc.length);
      return [...frEnsMatches, ...descMatches];
    }
  } else {
    for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = list[i];
        list[i] = list[j];
        list[j] = temp;}
    return list;
  }
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function entryCard(entry){
  const card = document.createElement('article');
  card.className = 'entry';
  card.innerHTML = `
    <div class="entry-head">
      <span class="fr-word">${escapeHtml(entry.fr)}</span>
      <span class="arrow">→</span>
      <span class="ens-word">${escapeHtml(entry.ens)}</span> (
      <span class="ens-transcription">${escapeHtml(entry.ens)}</span>)
    </div>
    ${entry.desc ? `<p class="entry-desc">${escapeHtml(entry.desc)}</p>` : ''}
  `;
  return card;
}

function render(){
  const filtered = getFiltered();
  els.totalCount.textContent = entries.length;
  els.filteredCount.textContent = filtered.length;

  els.results.innerHTML = '';
  if(entries.length === 0){
    els.results.innerHTML = `<div class="dico-introuvable">Dico introuvable</div>`;
    els.loadMore.hidden = true;
    return;
  }
  if(filtered.length === 0){
    els.results.innerHTML = `<div class="empty-search">Aucun mot ne correspond à cette recherche.</div>`;
    els.loadMore.hidden = true;
    return;
  }
  const slice = filtered.slice(0, visibleCount);
  slice.forEach(entry => els.results.appendChild(entryCard(entry)));
  els.loadMore.hidden = visibleCount >= filtered.length;
}

/* Toolbar events */
let searchTimer = null;
els.search.addEventListener('input', ()=>{
  clearTimeout(searchTimer);
  searchTimer = setTimeout(()=>{
    visibleCount = PAGE_SIZE;
    render();
  }, 120);
});

els.scopeToggle.addEventListener('click', (e)=>{
  const btn = e.target.closest('button');
  if(!btn) return;
  scope = btn.dataset.scope;
  [...els.scopeToggle.children].forEach(b=>b.classList.toggle('active', b===btn));
  visibleCount = PAGE_SIZE;
  render();
});

els.loadMore.addEventListener('click', ()=>{
  visibleCount += PAGE_SIZE;
  render();
});

els.refreshBtn.addEventListener('click', loadCsv);

/* Init */
loadCsv();