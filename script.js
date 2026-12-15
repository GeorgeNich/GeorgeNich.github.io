const email = 'george.nicholson1998@gmail.com';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const video = document.getElementById('traffic-replay');
const replayControl = document.getElementById('replay-control');
let replayPaused = reducedMotion.matches;
let replayInView = false;
document.getElementById('year').textContent = new Date().getFullYear();

// Native video controls remain available if this script cannot run.
video.controls = false;
replayControl.hidden = false;
function updateReplayLabel() {
  replayControl.innerHTML = video.paused
    ? 'Play replay <span aria-hidden="true">▷</span>'
    : 'Pause replay <span aria-hidden="true">Ⅱ</span>';
}
function syncReplay() {
  const previewVisible = !document.getElementById('melbourne-preview').hidden;
  if (replayInView && previewVisible && !replayPaused && !document.hidden) {
    video.play().catch(updateReplayLabel);
  } else {
    video.pause();
  }
  updateReplayLabel();
}
video.addEventListener('play', updateReplayLabel);
video.addEventListener('pause', updateReplayLabel);
replayControl.addEventListener('click', () => {
  replayPaused = !video.paused;
  syncReplay();
});
new IntersectionObserver(entries => {
  replayInView = entries[0].isIntersecting;
  syncReplay();
}, {threshold: 0.05}).observe(video);
reducedMotion.addEventListener('change', event => {
  replayPaused = event.matches;
  syncReplay();
});
document.addEventListener('visibilitychange', syncReplay);

function selectTab(tab, interactive = true) {
  const group = tab.closest('[role="tablist"]');
  group.querySelectorAll('[role="tab"]').forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if (group.closest('#grapevyne')) {
    if (!interactive) return;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (location.hash === '#grapevyne-architecture' && panel.id === 'grapevyne-preview') {
      history.replaceState(null, '', '#grapevyne');
    }
    // The tabs sit below the content. Keep the start of the new view in sight.
    const top = panel.getBoundingClientRect().top;
    if (top < document.querySelector('header').offsetHeight || group.getBoundingClientRect().bottom > innerHeight) {
      panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return;
  }
  replayControl.hidden = document.getElementById('melbourne-preview').hidden;
  syncReplay();
}
document.querySelectorAll('[role="tab"]').forEach(tab => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
    let target;
    if (event.key === 'ArrowRight') target = tabs[(tabs.indexOf(tab) + 1) % tabs.length];
    if (event.key === 'ArrowLeft') target = tabs[(tabs.indexOf(tab) - 1 + tabs.length) % tabs.length];
    if (event.key === 'Home') target = tabs[0];
    if (event.key === 'End') target = tabs[tabs.length - 1];
    if (target) { event.preventDefault(); selectTab(target); target.focus(); }
  });
});

const menu = document.getElementById('main-nav');
const menuToggle = document.querySelector('.menu-toggle');
menuToggle.hidden = false;
menu.dataset.collapsible = 'true';
function closeMenu() {
  menu.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
});
menu.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu(); menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('header')) closeMenu();
});
matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);

let copyReset;
document.getElementById('copy-email').addEventListener('click', async () => {
  const status = document.getElementById('copy-status');
  clearTimeout(copyReset);
  try {
    await navigator.clipboard.writeText(email);
    status.textContent = 'Email copied';
    copyReset = setTimeout(() => { status.textContent = ''; }, 4000);
  } catch {
    status.textContent = 'Select the email address above to copy it.';
  }
});
let scheduled = false;
function updateScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.querySelector('.scroll-progress').style.width = `${max > 0 ? Math.min(100, scrollY / max * 100) : 0}%`;
  let active = '';
  ['work', 'experience', 'background', 'contact'].forEach(id => {
    if (document.getElementById(id).getBoundingClientRect().top <= 170) active = id;
  });
  document.querySelectorAll('nav a').forEach(link => {
    const current = link.getAttribute('href') === `#${active}`;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  scheduled = false;
}
addEventListener('scroll', () => {
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll); }
}, {passive:true});
addEventListener('resize', updateScroll);
updateScroll();

const grapevyne = document.getElementById('grapevyne');
const architectureTab = document.getElementById('gv-tab-architecture');
function openGrapeVyneView() {
  if (location.hash === '#grapevyne-architecture') selectTab(architectureTab, false);
  if (location.hash === '#grapevyne') selectTab(document.getElementById('gv-tab-preview'), false);
}
openGrapeVyneView();
addEventListener('hashchange', openGrapeVyneView);

// The walkthrough and screenshots also work as direct links without a dialog.
const viewer = grapevyne.querySelector('dialog');
if (viewer.showModal) {
  const film = viewer.querySelector('video');
  const still = viewer.querySelector('img');
  const fullSize = viewer.querySelector('a');
  const title = viewer.querySelector('#gv-media-title');
  const browse = viewer.querySelector('.gv-browse');
  const steps = [
    ['dashboard', 'Winery dashboard', 'The winery dashboard shows orders awaiting action and the next payout date.'],
    ['inventory', 'Wine catalogue', 'Winery staff manage wine listings, prices, stock levels and publication status.'],
    ['fulfilment', 'Fulfilment', 'The winery can accept orders, arrange dispatch and manage collections.'],
    ['api', 'Checkout API', 'The API records one simulated payment and deducts three bottles from each winery’s stock.'],
    ['orders', 'Order split', 'The admin portal shows two orders under checkout GV-261215-0002, each with its own fulfilment status.'],
    ['payout', 'Winery payout', 'Saltgrass has $131.95 pending after commission, card and transfer fees.']
  ].map(([file, name, caption]) => ({ href: new URL('assets/grapevyne/' + file + '.png', document.baseURI).href, name, caption }));
  const play = grapevyne.querySelector('.gv-play');
  let index = 0;

  function showStep(next) {
    index = (next + steps.length) % steps.length;
    const step = steps[index];
    title.textContent = (index + 1) + ' / ' + steps.length + ' · ' + step.name;
    still.src = fullSize.href = step.href;
    still.alt = step.caption;
    browse.querySelector('p').textContent = step.caption;
  }

  for (const link of [play, ...grapevyne.querySelectorAll('a[data-view], .gv-stage a')]) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const demo = link === play;
      film.hidden = !demo;
      still.hidden = fullSize.hidden = browse.hidden = demo;
      if (demo) title.textContent = 'GrapeVyne · Checkout demo';
      else showStep(steps.findIndex(step => step.href === link.href));
      viewer.showModal();
      if (demo) film.play().catch(() => { /* Native controls allow manual playback. */ });
    });
  }
  browse.querySelector('button:first-child').addEventListener('click', () => showStep(index - 1));
  browse.querySelector('button:last-child').addEventListener('click', () => showStep(index + 1));
  viewer.addEventListener('keydown', event => {
    if (browse.hidden) return;
    if (event.key === 'ArrowLeft') showStep(index - 1);
    if (event.key === 'ArrowRight') showStep(index + 1);
  });
  viewer.querySelector('.gv-tools button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    film.pause();
    if (film.readyState) film.currentTime = 0;
  });
}

// Reveal each diagram once, including when the comparison stacks on mobile.
if (!reducedMotion.matches) {
  const diagrams = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      diagrams.unobserve(entry.target);
    }
  }, { threshold: 0.25 });
  grapevyne.querySelectorAll('.gv-system').forEach(figure => diagrams.observe(figure));
}

// Keep the full payment example readable without JavaScript.
const trace = grapevyne.querySelector('.gv-trace');
const payment = document.getElementById(trace.getAttribute('aria-controls'));
function showPayment(open) {
  payment.hidden = !open;
  trace.setAttribute('aria-expanded', String(open));
}
showPayment(location.hash === '#gv-payment');
trace.hidden = false;
addEventListener('hashchange', () => {
  if (location.hash !== '#gv-payment') return;
  showPayment(true);
  payment.scrollIntoView({ block: 'start', behavior: 'instant' });
});
trace.addEventListener('click', () => {
  showPayment(payment.hidden);
  if (payment.hidden && location.hash === '#gv-payment') {
    history.replaceState(null, '', '#grapevyne-engineering');
  }
  if (!payment.hidden && payment.getBoundingClientRect().bottom > innerHeight) {
    trace.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
});
