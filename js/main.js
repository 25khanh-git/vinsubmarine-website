/* VinSubmarine — shared header/footer + small interactions.
   Edit the menu and footer here once; every page picks it up. */

const NAV = [
  { href: './', label: 'Home' },
  { href: 'team', label: 'Our Team' },
  { href: 'vehicles', label: 'Vehicles' },
  { href: 'blog', label: 'Blog' },
  { href: 'competitions', label: 'Competitions' },
  { href: 'contact', label: 'Sponsors & Contact' },
];

const CONTACT = {
  email: 'vinsubmarine@gmail.com',
  phone: '(+84) 819 113 388',
  phoneLink: '+84819113388',
  facebook: 'https://www.facebook.com/profile.php?id=61597446227848',
};

/* Which page are we on? Works for /vehicles.html, /vehicles, /vehicles/ and / (home),
   so the active tab still lights up on hosts that hide the .html extension (e.g. Netlify). */
const pageName = path => (path.replace(/\/+$/, '').split('/').pop().replace(/^\.$/, '') || 'index').replace(/\.html$/i, '').toLowerCase() || 'index';
const PAGES = [...NAV.map(n => pageName(n.href)), 'support'];
const here = PAGES.includes(pageName(location.pathname)) ? pageName(location.pathname) : 'index'; // e.g. /repo-name/ on GitHub Pages = home
const isHere = href => pageName(href) === here;

const wordmark = '<span class="wordmark"><span class="vin">Vin</span><span class="sub">Submarine</span></span>';

function renderHeader() {
  const el = document.querySelector('[data-header]');
  if (!el) return;
  const links = NAV.map(n =>
    `<li><a href="${n.href}"${isHere(n.href) ? ' aria-current="page"' : ''}>${n.label}</a></li>`
  ).join('');
  el.className = 'site-header';
  el.innerHTML = `
    <nav class="nav" aria-label="Main">
      <a class="brand" href="./" aria-label="VinSubmarine home">
        <span class="mascot" aria-hidden="true"></span>${wordmark}
      </a>
      <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Open menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <ul class="nav__links" id="nav-links">${links}</ul>
      <a class="btn btn--red btn--support" href="support"${isHere('support') ? ' aria-current="page"' : ''}>Support us</a>
    </nav>`;

  const nav = el.querySelector('.nav');
  const toggle = el.querySelector('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
  });
  const onScroll = () => el.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function renderFooter() {
  const el = document.querySelector('[data-footer]');
  if (!el) return;
  el.className = 'site-footer';
  el.innerHTML = `
    ${REEF}
    <div class="footer__card">
      <div class="footer__grid">
        <div>
          ${wordmark}
          <p class="footer__tagline">Building robots that explore <span>under water.</span></p>
          <p>Autonomous underwater vehicles, built by students at VinUniversity, Hanoi.</p>
          <a class="btn btn--red" href="support">Support us</a>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>${NAV.map(n => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}
            <li><a href="support">Support us</a></li></ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul>
            <li><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></li>
            <li><a href="tel:${CONTACT.phoneLink}">Hotline: ${CONTACT.phone}</a></li>
            <li><a href="${CONTACT.facebook}" target="_blank" rel="noopener">Facebook</a></li>
          </ul>
        </div>
      </div>
      <div class="footer__base">
        <span>© ${new Date().getFullYear()} VinSubmarine, VinUniversity</span>
        <a href="#top" style="text-decoration:none">Back to top</a>
      </div>
    </div>`;
}

/* A row of sea creatures built from simple geometric shapes, shown above every footer.
   Colours follow the technical blue palette; red appears only as a small accent. */
const C = { sea: '#4a9eea', sun: '#3cc4d4', coral: '#d7263d', kelp: '#17479b', pink: '#a9d2f7', rock: '#7f95b5', navy: '#0b2a6b', bg: '#f7fbff' };
const arch = (x, y, w, h, fill) => `<path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z" fill="${fill}"/>`;
const REEF = `
<svg class="reef" viewBox="0 0 1200 270" role="img" aria-label="Illustration of a coral reef with a turtle, a jellyfish and a fish, drawn from simple shapes">
  <!-- coral -->
  ${arch(30, 100, 50, 130, C.kelp)}${arch(130, 70, 50, 160, C.kelp)}
  <rect x="80" y="150" width="50" height="80" fill="${C.sun}"/>
  <rect x="30" y="230" width="150" height="40" fill="${C.sea}"/>
  <circle cx="55" cy="78" r="20" fill="${C.pink}"/>
  <!-- turtle -->
  <path d="M250 232a100 100 0 0 1 200 0Z" fill="${C.navy}"/>
  <circle cx="350" cy="190" r="26" fill="${C.bg}"/>
  <rect x="232" y="232" width="86" height="34" rx="17" fill="${C.sea}"/>
  <rect x="382" y="232" width="86" height="34" rx="17" fill="${C.sea}"/>
  <circle cx="486" cy="206" r="30" fill="${C.sea}"/>
  <circle cx="496" cy="198" r="7" fill="${C.navy}"/>
  <!-- jellyfish -->
  <path d="M540 120a64 64 0 0 1 128 0Z" fill="${C.pink}"/>
  <rect x="552" y="128" width="20" height="78" rx="10" fill="${C.pink}"/>
  <rect x="594" y="128" width="20" height="110" rx="10" fill="${C.pink}"/>
  <rect x="636" y="128" width="20" height="64" rx="10" fill="${C.pink}"/>
  <circle cx="720" cy="40" r="12" fill="none" stroke="${C.sea}" stroke-width="6"/>
  <circle cx="748" cy="78" r="7" fill="none" stroke="${C.sea}" stroke-width="5"/>
  <!-- fish -->
  <path d="M756 150 700 100v100Z" fill="${C.coral}"/>
  <circle cx="820" cy="150" r="70" fill="${C.sun}"/>
  <circle cx="850" cy="132" r="15" fill="${C.bg}"/><circle cx="854" cy="132" r="6" fill="${C.navy}"/>
  ${arch(780, 226, 80, 44, C.rock)}
  <!-- seaweed -->
  <rect x="930" y="50" width="38" height="220" rx="19" fill="${C.kelp}"/>
  <rect x="978" y="130" width="38" height="140" rx="19" fill="${C.sun}"/>
  <!-- star -->
  <path d="M1110 80l76 76-76 76-76-76Z" fill="${C.sea}"/>
  <circle cx="1110" cy="156" r="24" fill="${C.bg}"/>
  <rect x="1060" y="232" width="100" height="38" fill="${C.kelp}"/>
</svg>`;

/* Tiny two-shape icons: <span class="glyph" data-glyph="1"></span> */
const GLYPHS = {
  1: `<rect x="2" y="20" width="24" height="24" fill="${C.sea}"/><rect x="26" y="2" width="24" height="24" fill="${C.pink}"/>`,
  2: `${arch(4, 4, 26, 40, C.coral)}<rect x="30" y="22" width="22" height="22" fill="${C.rock}"/>`,
  3: `<rect x="4" y="2" width="44" height="44" fill="${C.sun}"/>${arch(14, 22, 20, 24, C.coral)}<circle cx="24" cy="32" r="4" fill="${C.sun}"/>`,
  4: `<path d="M6 8h40a20 20 0 0 1-40 0Z" fill="${C.coral}"/><circle cx="26" cy="40" r="7" fill="${C.pink}"/>`,
  5: `<circle cx="18" cy="24" r="16" fill="${C.kelp}"/><path d="M30 8h18v32H30Z" fill="${C.navy}"/>`,
  6: `${arch(2, 2, 44, 44, C.navy)}${arch(14, 22, 20, 24, C.bg)}`,
};
function glyphs() {
  document.querySelectorAll('[data-glyph]').forEach(el => {
    el.innerHTML = `<svg viewBox="0 0 52 48" width="56" height="48" aria-hidden="true">${GLYPHS[el.dataset.glyph] || ''}</svg>`;
  });
}

/* Auto-scrolling photo strip: duplicate the photos once so the loop is seamless */
function strips() {
  document.querySelectorAll('.strip__track').forEach(track => {
    [...track.children].forEach(f => {
      const copy = f.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelector('img')?.setAttribute('alt', '');
      track.appendChild(copy);
    });
  });
  document.querySelectorAll('[data-strip-toggle]').forEach(btn => {
    const strip = document.getElementById('strip');
    const label = btn.querySelector('span');
    btn.addEventListener('click', () => {
      const paused = strip.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed', paused);
      label.textContent = paused ? 'Play photos' : 'Pause photos';
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) btn.hidden = true;
  });
}

/* Fade sections in as they scroll into view */
function reveals() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = document.querySelectorAll('main > section:not(.hero):not(.page-hero)');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) return; // already on screen: leave it visible
    el.classList.add('reveal'); io.observe(el);
  });
}

/* Rising bubbles in the hero */
function bubbles() {
  const box = document.querySelector('.bubbles');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 18; i++) {
    const b = document.createElement('i');
    const size = 6 + Math.random() * 22;
    b.style.width = b.style.height = size + 'px';
    b.style.left = Math.random() * 100 + '%';
    b.style.animationDuration = 7 + Math.random() * 9 + 's';
    b.style.animationDelay = -Math.random() * 14 + 's';
    box.appendChild(b);
  }
}

/* Carousel: scroll-snap track + arrows + dots */
function carousels() {
  document.querySelectorAll('[data-carousel]').forEach(root => {
    const track = root.querySelector('.carousel__track');
    const slides = [...track.children];
    const dots = root.querySelector('.carousel__dots');
    const prev = root.querySelector('[data-prev]');
    const next = root.querySelector('[data-next]');
    let index = 0;

    slides.forEach((s, i) => {
      s.setAttribute('role', 'group');
      s.setAttribute('aria-roledescription', 'slide');
      s.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
      const d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', `Go to slide ${i + 1}`);
      d.addEventListener('click', () => go(i));
      dots.appendChild(d);
    });

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: 'smooth' });
    }
    function sync() {
      index = Math.round(track.scrollLeft / track.clientWidth);
      [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === index));
    }
    prev.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    sync();
  });
}

renderHeader();
renderFooter();
bubbles();
carousels();
glyphs();
strips();
reveals();
