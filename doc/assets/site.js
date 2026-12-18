const root = document.documentElement;
const themeButton = document.querySelector('#theme');
try { root.dataset.theme = localStorage.getItem('ipyannote-theme') || 'light'; } catch {}
themeButton?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('ipyannote-theme', root.dataset.theme); } catch {}
});
document.querySelector('#menu')?.addEventListener('click', event => {
  const open = document.querySelector('.sidebar').classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});
async function copy(text, button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
  catch { button.textContent = 'Copy unavailable'; }
  setTimeout(() => { button.textContent = old; }, 1800);
}
document.querySelectorAll('.codehilite').forEach(block => {
  const button = document.createElement('button');
  button.className = 'copy-code'; button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy code');
  button.addEventListener('click', () => copy(block.querySelector('pre').innerText, button));
  block.append(button);
});
document.querySelectorAll('.parameter-example').forEach(block => {
  const button = document.createElement('button');
  button.className = 'copy-code'; button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy example value');
  button.addEventListener('click', () => copy(block.querySelector('code').textContent, button));
  block.append(button);
});
document.querySelector('#copy-page')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  try { const response = await fetch(button.dataset.source); if (!response.ok) throw Error(); await copy(await response.text(), button); }
  catch { button.textContent = 'Unavailable'; }
});
const dialog = document.querySelector('#search-dialog');
const input = document.querySelector('#search-input');
const results = document.querySelector('#search-results');
let index;
async function search() {
  if (!index) {
    try { const response = await fetch('search.json'); if (!response.ok) throw Error(); index = await response.json(); }
    catch { results.textContent = 'Search could not load. Use the sidebar navigation.'; return; }
  }
  const terms = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const hits = index.map(page => ({...page, rank: terms.reduce((score, term) => score + (page.title.toLowerCase().includes(term) ? 10 : 0), 0)}))
    .filter(page => terms.every(term => (page.title + ' ' + page.text).toLowerCase().includes(term)))
    .sort((a,b) => b.rank-a.rank).slice(0,12);
  results.replaceChildren();
  if (!hits.length) { const p=document.createElement('p'); p.textContent='No matching pages. Try “waveform”, “sync”, or “embed”.'; results.append(p); }
  for (const hit of hits) {
    const a=document.createElement('a'); a.href=hit.href; a.textContent=hit.title;
    const small=document.createElement('small'); small.textContent=hit.group; a.append(small); results.append(a);
  }
}
function openSearch() { if (!dialog) return; dialog.showModal(); input.focus(); search(); }
document.querySelector('#search-open')?.addEventListener('click', openSearch);
document.querySelector('#search-close')?.addEventListener('click', () => dialog.close());
input?.addEventListener('input', search);
input?.addEventListener('keydown', event => {
  if (event.key==='ArrowDown') { event.preventDefault(); results.querySelector('a')?.focus(); }
  if (event.key==='Enter') results.querySelector('a')?.click();
});
dialog?.addEventListener('click', event => { if(event.target===dialog) dialog.close(); });
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key==='k') { event.preventDefault(); openSearch(); }
});
const headings = document.querySelectorAll('main h2[id], main h3[id]');
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) if(entry.isIntersecting) {
    document.querySelectorAll('.toc a').forEach(a => a.classList.toggle('active', a.hash === '#' + entry.target.id));
  }
}, {rootMargin:'-90px 0px -65% 0px'});
headings.forEach(h => observer.observe(h));
// Keep Space on the spectrogram from starting a second audio player.
document.querySelector('.widget-gallery')?.addEventListener('keydown', event => {
  if (event.code !== 'Space' || !event.target.closest('.ipyannote-spectrogram')) return;
  const play = document.querySelector('.widget-controls .ipyannote-controls button');
  if (!play) return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) play.click();
}, {capture: true});
// Each lazy-loaded example has its own widget manager and audio player.
for (const frame of document.querySelectorAll('.walkthrough-output')) {
  function fitOutput() {
    const body = frame.contentDocument?.body;
    if (!body) return;
    new ResizeObserver(() => {
      if (body.offsetHeight) frame.style.height = body.offsetHeight + 'px';
    }).observe(body);
  }
  frame.addEventListener('load', fitOutput);
  if (frame.contentDocument?.readyState === 'complete') fitOutput();
}
for (const notebook of document.querySelectorAll('.widget-demo .live-example')) {
  const demo = notebook.closest('.widget-demo');
  const toggle = notebook.querySelector('.setup-toggle');
  const setupCell = notebook.querySelector('.nb-row');
  function setExpanded(expanded) {
    setupCell.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Hide sample setup cell' : 'Show sample setup cell';
  }
  let pinned;
  function syncPinState() {
    const stickyTop = parseFloat(getComputedStyle(notebook).top);
    const atTop = Math.abs(notebook.getBoundingClientRect().top - stickyTop) < 1;
    // Preserve manual toggles until the notebook enters or leaves its sticky position.
    if (atTop === pinned) return;
    pinned = atTop;
    setExpanded(!pinned);
  }
  const observer = new ResizeObserver(() => {
    if (toggle) syncPinState();
    demo.style.setProperty('--notebook-height', notebook.offsetHeight + 'px');
  });
  observer.observe(notebook);
  if (!toggle) continue;
  toggle.addEventListener('click', () => setExpanded(setupCell.hidden));
  window.addEventListener('scroll', syncPinState, {passive: true});
  window.addEventListener('resize', syncPinState);
  observer.observe(demo);
  syncPinState();
}
for (const example of document.querySelectorAll('.live-example')) {
  const status=example.querySelector('.example-status');
  const watcher=new MutationObserver(() => {
    if(example.querySelector('.ipyannote')) { status.textContent='Ready · click to explore'; watcher.disconnect(); }
  });
  watcher.observe(example, {subtree:true, childList:true});
  setTimeout(() => { if(!example.querySelector('.ipyannote')) status.textContent='Still loading. Check your connection and CDN script permissions.'; },30000);
}

for (const map of document.querySelectorAll('.gamepad-map')) {
  const status = map.querySelector('.pad-status');
  const readout = map.querySelector('.pad-inputs');
  const controls = new Map(Array.from(map.querySelectorAll('[data-input]'),
    node => [Number(node.dataset.input), node]));
  const names = ['A', 'B', 'X', 'Y', 'L₁', 'R₁', 'L₂', 'R₂', 'Back', 'Start',
    'Left stick press', 'Right stick press', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Home'];
  let active = new Set();
  let timer;

  function displayInputs(pad) {
    const next = new Set();
    const values = [];
    pad?.buttons.forEach((button, index) => {
      const trigger = index === 6 || index === 7;
      if (!button.pressed && !(trigger && button.value > 0.02)) return;
      next.add(index >= 12 && index <= 15 ? 12 : index);
      const name = names[index] ?? 'Button ' + index;
      values.push(trigger ? name + ' ' + Math.round(button.value * 100) + '%' : name);
    });
    for (const index of [10, 11]) {
      const stick = controls.get(index);
      const axis = index === 10 ? 0 : 2;
      const x = pad?.axes[axis] ?? 0;
      const y = pad?.axes[axis + 1] ?? 0;
      if (Math.hypot(x, y) > 0.15) {
        next.add(index);
        stick.style.translate = (x * 2.6) + 'cqi ' + (y * 2.6) + 'cqi';
        values.push(stick.getAttribute('aria-label') + ' (' + x.toFixed(2) + ', ' + y.toFixed(2) + ')');
      } else if (active.has(index)) {
        stick.style.removeProperty('translate');
      }
    }
    for (const index of active) {
      if (!next.has(index)) controls.get(index)?.classList.remove('pad-active');
    }
    for (const index of next) {
      if (active.has(index)) continue;
      controls.get(index)?.classList.add('pad-active');
    }
    active = next;
    const text = values.join(' + ') || 'No input';
    if (readout.textContent !== text) readout.textContent = text;
    readout.hidden = !pad;
  }

  function poll() {
    clearTimeout(timer);
    if (document.hidden) return;
    let pad;
    let message;
    try {
      const pads = Array.from(navigator.getGamepads()).filter(p => p?.connected);
      // Prefer the controller currently being used.
      pad = pads.find(p => p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > 0.15)) ?? pads[0];
      message = pad ? 'Connected · ' + pad.id : 'Waiting for a controller · Press any gamepad button';
      if (pad && pad.mapping !== 'standard') message += ' · Button positions may differ';
      timer = setTimeout(poll, pad ? 32 : 500);
    } catch (error) {
      message = error.name === 'SecurityError' ? 'Gamepad access is blocked for this page.'
        : 'Gamepad access requires Chrome on HTTPS or localhost.';
    }
    if (status.textContent !== message) status.textContent = message;
    status.classList.toggle('connected', Boolean(pad));
    displayInputs(pad);
  }
  window.addEventListener('gamepadconnected', poll);
  window.addEventListener('gamepaddisconnected', poll);
  document.addEventListener('visibilitychange', poll);
  poll();
}
