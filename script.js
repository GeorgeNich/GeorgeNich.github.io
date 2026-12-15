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
  if (group.closest('#clearlink')) {
    if (interactive && location.hash === '#clearlink-architecture' && tab.dataset.panel === 'clearlink-preview') {
      history.replaceState(null, '', '#clearlink');
    }
    return;
  }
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

function openClearlinkView() {
  if (location.hash === '#clearlink-architecture') selectTab(document.getElementById('clearlink-tab-architecture'), false);
  if (location.hash === '#clearlink') selectTab(document.getElementById('clearlink-tab-preview'), false);
}
openClearlinkView();
addEventListener('hashchange', openClearlinkView);

// Clearlink room membership and direct media paths.
(() => {
  const root = document.querySelector('#clearlink-architecture .mesh');
  const buttons = root.querySelectorAll('.mesh-sizes button');
  const totalLabel = root.querySelector('.mesh-total');
  // Both diagrams represent the same people in one call.
  const positions = {
    2: [
      [38, 116],
      [282, 116],
    ],
    3: [
      [160, 31],
      [41, 199],
      [279, 199],
    ],
    4: [
      [43, 33],
      [277, 33],
      [43, 199],
      [277, 199],
    ],
    5: [
      [160, 29],
      [35, 94],
      [285, 94],
      [81, 201],
      [239, 201],
    ],
  };
  const browser = ([x, y], i) => `<g transform="translate(${x} ${y})">
    <rect class="mesh-browser" x="-30" y="-24" width="60" height="48" rx="4"/>
    <path d="M-30 -12H30" stroke="#65849c"/>
    <g class="mesh-dots"><circle cx="-23" cy="-18" r="1.6"/><circle cx="-17" cy="-18" r="1.6"/><circle cx="-11" cy="-18" r="1.6"/></g>
    <text y="6" dy=".35em">${String.fromCharCode(65 + i)}</text>
  </g>`;
  const server = (x, y) => `<g class="mesh-server" transform="translate(${x} ${y})">
    <rect x="-50" y="-20" width="100" height="40" rx="4" fill="#203554" stroke="#99baf3" stroke-width="1.3"/>
    <g fill="none" stroke="#accbff" stroke-width="1.5">
      <rect x="-39" y="-8" width="17" height="6.5" rx="1.5"/><rect x="-39" y="1.5" width="17" height="6.5" rx="1.5"/>
      <path d="M-36 -4.75h2.5 M-36 4.75h2.5"/>
    </g>
    <text x="13" dy=".35em">Node.js</text>
  </g>`;
  const signal = ([x, y], [cx, cy]) => `<path d="M${x} ${y} L${cx} ${cy}" class="mesh-edge"/>`;
  // Stop each bidirectional arrow just outside the browser frame.
  function direct([x, y], [u, v]) {
    const dx = u - x,
      dy = v - y,
      length = Math.hypot(dx, dy);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const edge = Math.min(30 / Math.abs(dx), 24 / Math.abs(dy)) * length + 5;
    const end = length - edge;
    return `<path class="mesh-edge" transform="translate(${x} ${y}) rotate(${angle})"
      d="M${edge} 0H${end} M${edge + 6} -4 l-6 4 6 4 M${end - 6} -4 l6 4 -6 4"/>`;
  }
  // A is an ordinary peer. Route the two corner-to-corner links around it.
  function mediaView(peers) {
    if (peers.length !== 5) {
      const links = peers.flatMap((a, i) => peers.slice(i + 1).map((b) => direct(a, b)));
      return links.join('') + peers.map(browser).join('');
    }
    const centre = [160, 116];
    const corners = [
      [39, 31],
      [281, 31],
      [39, 201],
      [281, 201],
    ];
    const perimeter = [
      [0, 1],
      [1, 3],
      [3, 2],
      [2, 0],
    ]
      .map(([i, j]) => direct(corners[i], corners[j]))
      .join('');
    const diagonal =
      '<path class="mesh-edge" d="M74 43 C166 53 235 46 262 171 M79 39.5 74 43 79 47.5 M257 166 262 171 265 165"/>';
    const outer =
      '<g class="mesh-other">' +
      perimeter +
      diagonal +
      '<g transform="translate(0 232) scale(1 -1)">' +
      diagonal +
      '</g></g>';
    const spokes = corners.map((point) => direct(centre, point)).join('');
    return outer + spokes + [centre, ...corners].map(browser).join('');
  }
  function draw(count) {
    const peers = positions[count];
    const hub = [160, count === 3 ? 125 : 116];
    root.querySelector('.mesh-signal svg').innerHTML =
      peers.map((p) => signal(p, hub)).join('') + server(...hub) + peers.map(browser).join('');
    root.querySelector('.mesh-media svg').innerHTML = mediaView(peers);
    const total = (count * (count - 1)) / 2;
    totalLabel.innerHTML = `<strong>${total} direct connection${total === 1 ? '' : 's'}</strong> ${count - 1} per browser`;
    buttons.forEach((b) => b.setAttribute('aria-pressed', Number(b.value) === count));
  }
  buttons.forEach((button) => button.addEventListener('click', () => draw(Number(button.value))));
  draw(Number(root.querySelector('[aria-pressed=true]').value));
})();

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

const address = document.getElementById('email-address');
const copyEmail = document.getElementById('copy-email');
const copyLabel = copyEmail.querySelector('span');
const copyStatus = document.getElementById('copy-status');
let copyReset;
copyEmail.hidden = false;
copyEmail.addEventListener('click', async () => {
  clearTimeout(copyReset);
  try {
    await navigator.clipboard.writeText(address.textContent);
    copyLabel.textContent = 'Copied';
    copyStatus.classList.add('sr-only');
    copyStatus.textContent = 'Email address copied';
  } catch {
    copyLabel.textContent = 'Copy';
    copyStatus.classList.remove('sr-only');
    copyStatus.textContent = 'Select the address above to copy it manually.';
  }
  copyReset = setTimeout(() => {
    copyLabel.textContent = 'Copy';
    copyStatus.textContent = '';
  }, 4000);
});

let scheduled = false;
function updateScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.querySelector('.scroll-progress').style.width = `${max > 0 ? Math.min(100, scrollY / max * 100) : 0}%`;
  let active = '';
  ['work', 'experience', 'background', 'contact'].forEach(id => {
    if (document.getElementById(id).getBoundingClientRect().top <= 170) active = id;
  });
  // On tall screens the contact section cannot scroll up to the header.
  if (max > 0 && scrollY >= max - 2) active = 'contact';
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

// Every image opens in context, with a direct link if dialogs are unavailable.
const viewer = grapevyne.querySelector('dialog');
if (viewer.showModal) {
  const film = viewer.querySelector('video');
  const still = viewer.querySelector('img');
  const fullSize = viewer.querySelector('a');
  const title = viewer.querySelector('#gv-media-title');
  const play = grapevyne.querySelector('.gv-play');
  const screens = new Map([...grapevyne.querySelectorAll('a[data-view]')].map(link => [link.href, link.dataset]));

  for (const link of grapevyne.querySelectorAll('.gv-play, a[data-view], .gv-stage a')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const demo = link === play;
      const screen = screens.get(link.href);
      if (!demo && !screen) return;
      event.preventDefault();
      film.hidden = !demo;
      still.hidden = fullSize.hidden = demo;
      title.textContent = demo ? 'GrapeVyne · Checkout demo' : screen.view;
      if (!demo) {
        still.src = fullSize.href = link.href;
        still.alt = screen.alt;
      }
      viewer.showModal();
      if (demo) film.play().catch(() => { /* Native controls allow manual playback. */ });
    });
  }
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    film.pause();
    if (film.readyState) film.currentTime = 0;
  });
  addEventListener('hashchange', () => {
    if (viewer.open) viewer.close();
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
