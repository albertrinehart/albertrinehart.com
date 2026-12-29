// Platform page: the sentence that flips through trains, and the videos.
(function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Real pairs of a line and a station it stops at. "/" is where a long name breaks into two rows.
  // Don't add a pair without checking that the train stops there.
  const STATIONS = {
    L: 'Bedford Av.|Lorimer St.|Jefferson St.|Myrtle-/Wyckoff Avs.|8 Av.|Halsey St.|Broadway/Junction.|Graham Av.',
    S: 'Times Sq-/42 St.|Franklin Av.|Botanic/Garden.|Beach 90 St.|Broad/Channel.|Prospect Park.',
    7: 'Flushing-/Main St.|Mets-/Willets Point.|34 St-/Hudson Yards.|Vernon Blvd-/Jackson Av.|46 St-/Bliss St.|Court Sq.|Queensboro/Plaza.|74 St-/Broadway.|Junction Blvd.|Times Sq-/42 St.|82 St-/Jackson Hts.',
    4: '161 St-Yankee/Stadium.|Woodlawn.|Crown Hts-/Utica Av.|Fordham Rd.|Bowling/Green.|Borough Hall.',
    5: 'Eastchester-/Dyre Av.|E 180 St.|Pelham Pkwy.|Wall St.|Morris Park.',
    6: 'Astor Pl.|Pelham Bay/Park.|23 St-Baruch/College.|Spring St.|68 St-Hunter/College.|Parkchester.|3 Av-/138 St.',
    F: 'York St.|Coney Island-/Stillwell Av.|Jamaica-/179 St.|Delancey St-/Essex St.|Forest Hills-/71 Av.|Kings Hwy.|W 8 St-/NY Aquarium.|Smith-/9 Sts.|15 St-/Prospect Park.|Kew Gardens-/Union Tpke.|Broadway-/Lafayette St.|2 Av.',
    D: 'Norwood-/205 St.|Tremont Av.|34 St-/Herald Sq.|Fordham Rd.|Atlantic Av-/Barclays Ctr.',
    B: 'Brighton/Beach.|Sheepshead/Bay.|42 St-/Bryant Pk.',
    M: 'Forest Hills-/71 Av.|63 Dr-/Rego Park.',
    A: 'Inwood-/207 St.|Ozone Park-/Lefferts Blvd.|High St.|Dyckman St.|Nostrand Av.|Jay St-/MetroTech.|W 4 St-/Wash Sq.|125 St.|Beach 44 St.',
    C: 'Euclid Av.|72 St.|Lafayette Av.',
    E: 'Jackson Hts-/Roosevelt Av.|World Trade/Center.|Court Sq-/23 St.|Queens Plaza.|Briarwood.|Kew Gardens-/Union Tpke.',
    N: 'Astoria-/Ditmars Blvd.|Astoria Blvd.|Broadway.|8 Av.|Queensboro/Plaza.|Coney Island-/Stillwell Av.|30 Av.',
    Q: 'Coney Island-/Stillwell Av.|Brighton/Beach.|Ocean Pkwy.|Prospect Park.|Sheepshead/Bay.|DeKalb Av.|96 St.',
    R: 'Bay Ridge-/95 St.|Union St.|Steinway St.|Whitehall St-/South Ferry.|Forest Hills-/71 Av.|Grand Av-/Newtown.|Times Sq-/42 St.',
    W: 'Prince St.|57 St-/7 Av.|Astoria-/Ditmars Blvd.|Whitehall St-/South Ferry.',
    1: 'South Ferry.|231 St.|Marble Hill-/225 St.|66 St-Lincoln/Center.|Dyckman St.|Houston St.',
    2: 'Wakefield-/241 St.|Gun Hill Rd.|3 Av-/149 St.|Grand Army/Plaza.|Pelham Pkwy.',
    3: 'New Lots Av.|Harlem-/148 St.|Clark St.|Atlantic Av-/Barclays Ctr.|135 St.',
    G: 'Greenpoint Av.|Court Sq.|Nassau Av.|Bedford-/Nostrand Avs.|21 St.',
    J: 'Marcy Av.|Broad St.|121 St.|Chambers St.|Broadway/Junction.|75 St-/Elderts Ln.|Canal St.|Bowery.|85 St-/Forest Pkwy.|Crescent St.|Delancey St-/Essex St.',
    Z: 'Fulton St.',
  };
  // Where each spin lands, in order. Never the same color twice in a row.
  const LANDINGS = [
    ['7', 'Flushing-/Main St.'], ['4', '161 St-Yankee/Stadium.'], ['Q', 'Coney Island-/Stillwell Av.'],
    ['1', 'South Ferry.'], ['N', 'Astoria-/Ditmars Blvd.'], ['G', 'Greenpoint Av.'],
    ['A', 'W 4 St-/Wash Sq.'], ['D', 'Norwood-/205 St.'], ['J', 'Marcy Av.'],
    ['6', 'Astor Pl.'], ['E', 'Jackson Hts-/Roosevelt Av.'], ['L', 'Bedford Av.'],
  ];
  const COLORS = {
    ACE: '#0062CF', BDFM: '#EB6800', G: '#799534', JZ: '#8E5C33', LS: '#7C858C',
    NQRW: '#F6BC26', 123: '#D82233', 456: '#009952', 7: '#9A38A1',
  };
  const colorOf = (line) => COLORS[Object.keys(COLORS).find((lines) => lines.includes(line))];
  const pair = (line, name) => ({ line, color: colorOf(line), rows: [...name.split('/'), ''].slice(0, 2) });
  const PAIRS = Object.entries(STATIONS).flatMap(([line, names]) => names.split('|').map((name) => pair(line, name)));

  // The speed of the wheel, in flips a second: slow, very fast, slow. 4.8 seconds in all, under
  // the 5 that would call for a pause button.
  const UP = 1.75, FAST = 0.4, DOWN = 2.65, LENGTH = UP + FAST + DOWN;
  const START = 1 / 0.7, TOP = 12, END = 1.15;
  const smoother = (x) => x * x * x * (x * (6 * x - 15) + 10);
  const smooth = (x) => x * x * (3 - 2 * x);
  const speed = (t) => {
    if (t < UP) return START * (TOP / START) ** smoother(t / UP);
    if (t < UP + FAST) return TOP;
    return END * (TOP / END) ** (1 - smoother(Math.min(1, (t - UP - FAST) / DOWN)));
  };
  // How far the wheel has turned at each millisecond, scaled so that it stops exactly on a station.
  const STEPS = LENGTH * 1000;
  const turned = [0];
  for (let i = 0; i < STEPS; i++) turned.push(turned[i] + speed((i + 0.5) / 1000) / 1000);
  const COUNT = Math.round(turned[STEPS]);
  const placeAt = (t) => (turned[Math.min(STEPS, Math.round(t * 1000))] * COUNT) / turned[STEPS];

  // On a laptop the sentence is set in four long rows, with the name on one. Matches platform.css.
  const wide = window.matchMedia('(min-width: 640px) and (orientation: landscape)');
  const setRows = ([a, b]) => (wide.matches ? [a.endsWith('-') || !b ? a + b : `${a} ${b}`, ''] : [a, b]);

  const say = document.querySelector('.say');
  const button = document.querySelector('.again');

  if (say && button) {
    // Each window holds the one leaving and the one arriving.
    const windows = [say.querySelector('.dot'), ...say.querySelectorAll('.name')].map((el) => {
      const leaving = el.firstElementChild;
      const arriving = leaving.cloneNode(true);
      arriving.style.transform = 'translateY(100%)';
      el.append(arriving);
      return [leaving, arriving];
    });
    const write = (side, { line, color, rows }) => {
      const dot = windows[0][side];
      dot.style.background = color;
      dot.style.color = 'NQRW'.includes(line) ? '#000' : '#FFF';
      dot.firstElementChild.textContent = line;
      // A space keeps an empty row the height of a full one.
      setRows(rows).forEach((row, i) => { windows[i + 1][side].textContent = row || '\u00a0'; });
    };
    // The line under the sentence. Its color changes only while it's off screen, never at the wheel's
    // speed, because a large area flashing that fast can cause seizures.
    const train = document.querySelector('.train');
    const drive = (from, to, easing) => train.animate(
      [{ transform: `translateX(${from})` }, { transform: `translateX(${to})` }],
      { duration: 1100, easing, fill: 'both' },
    );
    const paint = ({ color }) => { train.style.background = color; };
    const park = () => { train.getAnimations().forEach((a) => a.cancel()); paint(now); };
    const slide = (part) => windows.forEach(([leaving, arriving]) => {
      leaving.style.transform = `translateY(${-100 * part}%)`;
      arriving.style.transform = `translateY(${100 * (1 - part)}%)`;
    });

    let now = pair('L', 'Bedford Av.');
    let landing = 0;
    let frame = 0;

    // The stations to pass: another color each time, and only two-row names, so both rows keep moving.
    const route = () => {
      const [line, name] = LANDINGS[landing++ % LANDINGS.length];
      const end = pair(line, name);
      const long = PAIRS.filter((p) => p.rows[1]);
      const list = [now];
      while (list.length < COUNT) {
        const next = long[Math.floor(Math.random() * long.length)];
        const isLast = list.length === COUNT - 1;
        if (next.color !== list[list.length - 1].color && !list.includes(next) && !(isLast && next.color === end.color)) list.push(next);
      }
      return [...list, end];
    };

    const spin = () => {
      if (frame || still.matches) return;
      const list = route();
      const start = performance.now();
      let shown = -1;
      let arriving = false;
      drive('0', '101%', 'cubic-bezier(0.6, 0, 1, 1)');
      const stop = (at) => { now = at; write(0, now); slide(0); park(); frame = 0; };
      const step = (time) => {
        const t = Math.max(0, (time - start) / 1000);
        if (still.matches) { landing = 0; stop(pair('L', 'Bedford Av.')); return; }
        if (t >= LENGTH) { stop(list[COUNT]); return; }
        // The new train pulls in as the wheel slows, and both stop together.
        if (!arriving && t >= LENGTH - 1.1) {
          arriving = true;
          paint(list[COUNT]);
          drive('-101%', '0', 'cubic-bezier(0, 0, 0.3, 1)');
        }
        const place = placeAt(t);
        const i = Math.min(COUNT - 1, Math.floor(place));
        if (i !== shown) { write(0, list[i]); write(1, list[i + 1]); shown = i; }
        // Each flip takes 0.42 seconds, or all the time there is when they come faster than that.
        const share = Math.min(1, 0.42 * speed(t));
        slide(smooth(Math.max(0, (place - i - (1 - share)) / share)));
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    // Set the sentence to the width of the column. On phones the longest row fills it. On bigger screens
    // it only shrinks, where the system font is wider than San Francisco. Every name counts, so the
    // size never changes from one to the next.
    const phone = window.matchMedia('(max-width: 767px)');
    const measure = () => {
      const fixed = wide.matches
        ? ['You know where you’re going.']
        : [...say.querySelectorAll('.words')].map((row) => row.textContent);
      const ruler = document.createElement('span');
      ruler.className = 'ruler';
      say.append(ruler);
      ruler.append(...[...fixed, ...PAIRS.flatMap((p) => setRows(p.rows))].map((text) => {
        const line = document.createElement('span');
        line.style.display = 'block';
        line.textContent = text;
        return line;
      }));
      const ems = ruler.offsetWidth / parseFloat(getComputedStyle(say).fontSize);
      ruler.remove();
      return ems;
    };
    const fit = () => {
      const widest = measure();
      const room = say.clientWidth - 1;
      say.style.setProperty('--full', `${room / widest}px`); // Used on phones.
      say.style.setProperty('--fit', 1);
      const size = parseFloat(getComputedStyle(say).fontSize);
      if (!phone.matches) say.style.setProperty('--fit', Math.min(1, room / (widest * size)));
    };
    // Safari can run this script before the stylesheets arrive, when any measurement is wrong. So measure
    // again whenever the column's width changes, which it does when they arrive, and once all is loaded.
    let width = 0;
    const refit = () => { width = say.clientWidth; fit(); };
    refit();
    new ResizeObserver(() => { if (say.clientWidth !== width) refit(); }).observe(say);
    window.addEventListener('load', refit);
    window.addEventListener('resize', refit);
    wide.addEventListener('change', () => { refit(); if (!frame) write(0, now); });
    phone.addEventListener('change', refit);
    if (document.fonts) document.fonts.ready.then(refit);

    const settle = () => {
      button.hidden = still.matches;
      if (still.matches && !frame) { landing = 0; now = pair('L', 'Bedford Av.'); write(0, now); park(); }
    };
    settle();
    still.addEventListener('change', settle);
    button.addEventListener('click', spin);

    // One spin by itself, two seconds after the page is first seen. Then it stays still until asked.
    const first = () => setTimeout(() => { if (!landing) spin(); }, 2000);
    if (document.hidden) document.addEventListener('visibilitychange', first, { once: true });
    else first();
  }

  // Videos. The page holds a picture of the first frame, which works without script. Here a video
  // goes on top of it, loads when it's first on screen, and plays only while it's there. Visitors
  // who turn off motion keep the picture until they press Play.
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  document.querySelectorAll('[data-video]').forEach((box) => {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.preload = 'none';
    video.setAttribute('aria-hidden', 'true'); // The picture under it has the description.
    video.tabIndex = -1;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'play';
    box.append(video);
    box.parentElement.append(toggle); // After the caption, if there is one.

    let wanted = !still.matches;
    let visible = false;

    const label = () => {
      const word = wanted ? 'Pause' : 'Play';
      toggle.textContent = word;
      toggle.setAttribute('aria-label', `${word} video: ${box.dataset.name}`);
    };
    const load = () => {
      const look = dark.matches ? 'dark' : 'light';
      if (video.dataset.look === look) return;
      const at = video.currentTime;
      const base = `${box.dataset.video}-${look}-720`;
      video.dataset.look = look;
      video.poster = `${base}.jpg`;
      video.src = `${base}.mp4`;
      if (at) video.currentTime = at;
    };
    const update = () => {
      if (!visible || !wanted) { video.pause(); return; }
      load();
      // Stopped by the browser, such as in Low Power Mode: offer Play.
      video.play().catch((error) => { if (error.name === 'NotAllowedError') { wanted = false; label(); } });
    };

    label();
    toggle.addEventListener('click', () => { wanted = !wanted; label(); update(); });
    still.addEventListener('change', () => { wanted = !still.matches; label(); update(); });
    dark.addEventListener('change', () => { if (video.dataset.look) { load(); update(); } });
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    }, { threshold: 0.25 }).observe(box);
  });

  // On phones, pictures sit in rows that swipe. Safari waits to load a picture that's off to the side,
  // so load a whole row once it's near the screen.
  if (window.matchMedia('(max-width: 767px)').matches) {
    const near = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      near.unobserve(entry.target);
      entry.target.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    }), { rootMargin: '600px 0px' });
    document.querySelectorAll('.media').forEach((row) => near.observe(row));
  }
})();
