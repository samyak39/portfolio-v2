'use strict';

const root = document.documentElement;
const byId = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const theme = byId('themeBtn');
const menu = byId('hamb');
const links = byId('navLinks');
const compact = matchMedia('(max-width: 900px)');
root.classList.add('js');

function reflectTheme() {
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
}
reflectTheme();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  reflectTheme();
  try { localStorage.setItem('sj-theme', root.dataset.theme); } catch {}
});

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  links.hidden = compact.matches && !open;
}
toggleMenu(false);
menu.addEventListener('click', () => toggleMenu(links.hidden));
compact.addEventListener('change', () => toggleMenu(false));
links.addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
for (const type of ['focusin','click']) {
  document.addEventListener(type, event => {
    if (!links.contains(event.target) && !menu.contains(event.target)) toggleMenu(false);
  });
}

// Keep direct fragment links and browser history intact.
const sections = Array.from(links.querySelectorAll('a'), link => [link, document.querySelector(link.hash)]);
function highlight() {
  let current;
  for (const pair of sections) {
    if (pair[1].getBoundingClientRect().top <= 140) current = pair[0];
  }
  if (byId('contact').getBoundingClientRect().top <= 200) current = null;
  for (const [link] of sections) {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
let frame = 0;
function requestHighlight() {
  if (!frame) frame = requestAnimationFrame(() => { highlight(); frame = 0; });
}
window.addEventListener('scroll', requestHighlight, {passive:true});
window.addEventListener('resize', requestHighlight);
highlight();

// Native modal focus containment. Close handlers also stop game clocks.
function showPanel(dialog, control) {
  dialog.showModal();
  dialog.scrollTop = 0;
  control.focus({preventScroll:true});
}
const resume = byId('resumeModal');
const resumeOpener = byId('viewResume');
// WebKit can skip controls or put focus on the dialog frame.
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab' && event.code !== 'Tab') return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const dialog = document.querySelector('dialog[open]');
  if (!dialog) return;
  event.preventDefault();

  // Game state can hide or disable controls between keystrokes.
  const stops = Array.from(dialog.querySelectorAll('a[href],button,input,[tabindex]'))
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') &&
      !el.closest('[hidden],[inert]') && el.getClientRects().length &&
      getComputedStyle(el).visibility === 'visible');
  if (!stops.length) return;

  // From the frame, Tab goes to the first stop and Shift+Tab to the last.
  const index = stops.indexOf(document.activeElement);
  const next = event.shiftKey
    ? (index <= 0 ? stops.length - 1 : index - 1)
    : (index + 1) % stops.length;
  stops[next].focus();
}, true);

for (const [dialog, opener] of [
  [byId('gameModal'), byId('playBounce')],
  [byId('colourModal'), byId('playColour')],
  [byId('gate'), byId('warmup')],
  [resume, resumeOpener]
]) {
  dialog.addEventListener('close', () => {
    if (opener.isConnected && !document.querySelector('dialog[open]')) {
      opener.focus({preventScroll:true});
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}
resumeOpener.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showPanel(resume, byId('rmClose'));
  resume.querySelector('.rm-body').scrollTop = 0;
});
byId('rmClose').addEventListener('click', () => resume.close());

const form = document.querySelector('.cform');
if (location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname) ||
    document.querySelector('meta[name="local-preview"]')) {
  form.addEventListener('submit', event => event.preventDefault());
  const send = form.querySelector('button');
  send.disabled = true;
  send.textContent = 'Sending disabled in preview';
} else if (new URLSearchParams(location.search).get('sent') === '1') {
  byId('cfOk').classList.add('show');
  history.replaceState(null, '', location.pathname+'#contact');
}
