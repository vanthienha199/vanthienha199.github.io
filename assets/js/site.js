// Text first. The scene is an extra layer and starts after the page has painted.
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// headings rise once, the first time they come into view
if (!still && 'IntersectionObserver' in window) {
  root.classList.add('motion');
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('h2').forEach((h) => seen.observe(h));
}

// the marker under the menu slides to the part being read
const links = [...document.querySelectorAll('.menu a[href^="#"]')];
const marker = document.querySelector('.marker');
const parts = links.map((a) => document.querySelector(a.getAttribute('href')));
let current = -2;
function mark() {
  let i = -1;
  parts.forEach((p, k) => { if (links[k].offsetWidth && p.getBoundingClientRect().top < innerHeight * 0.5) i = k; });
  if (i === current) return;
  current = i;
  links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  if (i < 0) { marker.style.opacity = 0; return; }
  marker.style.opacity = 1;
  marker.style.transform = `translateX(${links[i].offsetLeft}px) scaleX(${links[i].offsetWidth})`;
}
addEventListener('scroll', mark, { passive: true });
addEventListener('resize', () => { current = -2; mark(); });
document.fonts?.ready.then(() => { current = -2; mark(); });
mark();

function hasWebGL() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
function begin() {
  if (!hasWebGL()) return;
  import('./scene.js')
    .then((m) => m.start(document.getElementById('scene'), { still }))
    .catch((e) => { root.classList.remove('scene-on'); console.warn('Scene not started:', e.message); });
}
requestAnimationFrame(() => setTimeout(begin, 60));
