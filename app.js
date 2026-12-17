const $ = (selector) => document.querySelector(selector);
const story = $('#story'),
  scene = $('.scene'),
  map = $('.map'),
  orbit = $('.orbit');
const hero = $('.hero'),
  cup = $('.vessel'),
  surface = $('.surface'),
  star = $('.guiding-star'),
  rise = $('.rise'),
  lines = $('.lines'),
  center = $('.center'),
  intro = $('.intro'),
  hint = $('.hint'),
  findButton = $('.intro .primary');
const match = $('#match'),
  panel = $('#panel'),
  product = $('#product');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => n * n * (3 - 2 * n);
const phase = (p, a, b) => ease(clamp((p - a) / (b - a)));
let progress = 0,
  frame,
  scrollRange,
  height,
  startWidth,
  endWidth,
  starX,
  starY,
  wheelSize,
  lastFrame;
let active = -1,
  position = 0,
  reveal,
  selected,
  journey;
const buttons = signs.map(([name], i) => {
  const button = document.createElement('button');
  if (name.length > 7) button.dataset.long = '';
  button.className = 'sign';
  button.setAttribute('aria-pressed', false);
  button.style.setProperty('--angle', i * 30 + 'deg');
  button.innerHTML = `
    <i class="hit" aria-hidden="true"></i>
    <span class="glass"><span class="caption"><b aria-hidden="true">&#${9800 + i};&#xfe0e;</b>${name}</span></span>`;
  button.onclick = () => select(i);
  orbit.append(button);
  return button;
});
for (let i = 0; i < 58; i++) {
  const light = document.createElement('i');
  light.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 100 +
    '%;--size:' +
    (1 + Math.random() * 2.3) +
    'px;--time:' +
    (2 + Math.random() * 4) +
    's;--offset:-' +
    Math.random() * 7 +
    's';
  $('.lights').append(light);
}

function measure() {
  if (story.hidden) return;
  height = scene.clientHeight;
  startWidth = cup.offsetWidth;
  wheelSize = $('.wheel').offsetWidth;
  // Track the bright star in the artwork as the rim opens up.
  starX = 0.0405 * startWidth;
  starY = cup.offsetTop - height / 2 - 0.142 * cup.offsetHeight;
  const ceramic = $('.porcelain');
  endWidth = Math.max(ceramic.offsetHeight, ceramic.offsetWidth) * 1.24;
  scrollRange = Math.max(1, story.offsetHeight - innerHeight);
  requestRender();
}

// Scroll fraction, logarithmic zoom, tilt in degrees, and tracking of the star.
// After the rim fills the viewport, the remaining motion belongs to the sky.
const cameraKeys = [
  [0, 0, 67, 0],
  [0.1, 0.025, 66.6, 0.053],
  [0.2, 0.132, 62, 0.242],
  [0.3, 0.303, 53, 0.525],
  [0.39, 0.483, 41, 0.78],
  [0.47, 0.65, 29, 0.934],
  [0.54, 0.783, 19, 0.993],
  [0.61, 0.893, 11, 1],
  [0.68, 0.965, 5, 1],
  [0.77, 1, 0, 1],
];

// Shared slopes keep velocity continuous across frames, even when scrolling backwards.
function cameraTrack(column) {
  const slopes = cameraKeys.map(([p], i, keys) => {
    if (!i || i === keys.length - 1) return 0;
    const left = keys[i - 1],
      right = keys[i + 1];
    const a = (keys[i][column] - left[column]) / (p - left[0]);
    const b = (right[column] - keys[i][column]) / (right[0] - p);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return (p) => {
    const i = cameraKeys.findIndex(([end]) => end > p);
    if (i < 0) return cameraKeys.at(-1)[column];
    if (i === 0) return cameraKeys[0][column];
    const start = cameraKeys[i - 1],
      end = cameraKeys[i];
    const span = end[0] - start[0],
      t = (p - start[0]) / span;
    return (
      start[column] +
      (end[column] - start[column]) * ease(t) +
      span * t * (1 - t) * ((1 - t) * slopes[i - 1] - t * slopes[i])
    );
  };
}
const zoomAt = cameraTrack(1),
  tiltAt = cameraTrack(2),
  aimAt = cameraTrack(3);

function drawCamera(p) {
  const aim = aimAt(p),
    pitch = tiltAt(p);
  const turn = 1 - pitch / 67;
  const scale = Math.pow(endWidth / startWidth, zoomAt(p));
  rise.style.setProperty('--shine', phase(p, 0.22, 0.42) * (1 - phase(p, 0.47, 0.61)));
  rise.style.setProperty('--reflection', 25 + 52 * phase(p, 0.18, 0.65) + '%');
  const foreshortening = 1 / Math.cos((67 * Math.PI) / 180);
  cup.style.transform = `translate(-50%,-50%) translate(${-starX * aim}px,${-starY * aim}px) scale(${scale})`;
  rise.style.transform = `rotateX(${pitch}deg) scaleY(${foreshortening}) rotate(${-3 * turn}deg)`;

  hint.style.opacity = 1 - phase(p, 0, 0.085);
  findButton.style.opacity = 1 - phase(p, 0.015, 0.13);
  intro.style.transform = `translateY(${-height * 0.21 * phase(p, 0, 0.305)}px)`;
  hero.style.opacity = 1 - phase(p, 0.05, 0.245);
  hero.inert = p > 0.12;

  // Keep the sky covered by the first view until the overhead view is opaque.
  const topView = phase(p, 0.35, 0.65);
  // Feather the new reflection outwards from the star, without exposing the image edges.
  const open = phase(p, 0.37, 0.77);
  surface.style.maskImage = open === 1 ? 'none' : '';
  surface.style.setProperty('--aperture', open * 158 - 57 + '%');
  surface.style.transform = `translate(-50%,-50%) scale(${1.045 - 0.045 * phase(p, 0.45, 0.84)})`;
  surface.style.opacity = topView;
  cup.style.visibility = p >= 0.77 ? 'hidden' : 'visible';

  // Carry a single point of light from the tea to the title.
  const settle = phase(p, 0.68, 0.89);
  star.style.opacity = phase(p, 0.415, 0.59) * (1 - phase(p, 0.855, 0.895));
  star.style.transform = `translate(-50%,-50%) translate(${starX * (1 - aim)}px,${starY * (1 - aim) - 0.165 * wheelSize * settle}px) scale(${1 + 0.85 * (1 - settle) + 0.8 * (1 - phase(p, 0.5, 0.69))})`;
  lines.style.opacity = phase(p, 0.55, 0.81);
  lines.style.transform = `translate(-50%,-50%) scale(${0.7 + 0.3 * phase(p, 0.53, 0.94)})`;
  map.style.opacity = phase(p, 0.53, 0.68);
  center.style.visibility = p < 0.735 ? 'hidden' : 'visible';
  center.style.setProperty('--title-opacity', phase(p, 0.805, 0.915));
  center.style.setProperty('--star-opacity', phase(p, 0.855, 0.895));
  map.inert = p < 0.9;

  buttons.forEach((button, i) => {
    const start = 0.734 + i * 0.013;
    const appear = phase(p, start, start + 0.123);
    if (button.style.getPropertyValue('--appear') === String(appear)) return;
    button.style.scale = 0.87 + 0.13 * appear;
    button.style.visibility = appear ? 'visible' : 'hidden';
    button.style.setProperty('--appear', appear);
    button.inert = appear < 0.55;
  });
}

function render(now = performance.now()) {
  frame = null;
  if (story.hidden) return;
  const target = clamp(scrollY / scrollRange);
  const elapsed = lastFrame ? Math.max(0, Math.min(48, now - lastFrame)) : 16;
  lastFrame = now;
  // Use time rather than frame count so 60 Hz and 120 Hz displays follow the same curve.
  const smoothing = reduced.matches ? 1 : 1 - Math.exp(-elapsed / 105);
  progress += (target - progress) * smoothing;
  if (Math.abs(target - progress) < 0.0004) progress = target;
  else requestRender();
  drawCamera(reduced.matches ? +(progress > 0.4) : progress);
}
function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}
addEventListener('scroll', requestRender, { passive: true });
addEventListener('resize', measure);
reduced.addEventListener('change', requestRender);
measure();
function cancelJourney() {
  cancelAnimationFrame(journey);
}
for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  addEventListener(event, cancelJourney, { passive: true });
}
function findTea() {
  cancelJourney();
  if (reduced.matches || progress > 0.85) {
    scrollTo(0, scrollRange);
    return;
  }
  const start = performance.now(),
    from = scrollY;
  const duration = 3300 * (1 - progress);
  // Short ramps ease into the move and let the last signs settle.
  const ramp = 0.12;
  const edge = (t) => (t * t) / (2 * ramp * (1 - ramp));
  function advance(now) {
    const t = clamp((now - start) / duration);
    const travel = t < ramp ? edge(t) : t > 1 - ramp ? 1 - edge(1 - t) : (t - ramp / 2) / (1 - ramp);
    scrollTo(0, from + (scrollRange - from) * travel);
    if (t < 1) journey = requestAnimationFrame(advance);
  }
  journey = requestAnimationFrame(advance);
}
document.querySelectorAll('[data-find]').forEach((btn) => (btn.onclick = findTea));

const money = (value) => value.toLocaleString('ru-RU') + ' ₽';
const closeButton =
  '<button class="close" aria-label="Закрыть" data-close><img src="assets/close.svg" alt=""></button>';
const photo = (id, alt = '') => '<img src="assets/' + id + '.webp" alt="' + alt + '">';
const arrow = (id, label) =>
  '<button class="arrow" data-direction="' +
  id +
  '" aria-label="' +
  label +
  '"><img src="assets/' +
  id +
  '.svg" alt=""></button>';
function select(i, instant = false) {
  if (progress < 0.995) findTea();
  clearTimeout(reveal);
  packages.stop();
  if (match.open) match.close();
  // Take the shorter arc, keeping all twelve labels upright.
  position += ((((i - position) % 12) + 18) % 12) - 6;
  active = i;
  orbit.style.setProperty('--spin', -position * 30 + 'deg');
  map.classList.add('chosen');
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  const [, genitive, description, ...options] = signs[i];
  selected = instant && options.includes(history.state?.choice) ? history.state.choice : options[0];
  match.innerHTML = `
    <div class="portrait">${photo('sign' + i)}</div>
    ${closeButton}
    <div class="reading">
      <h2 id="match-title">Чай для ${genitive}</h2>
      <p>${description}</p>
      <div class="choices">${options
        .map(
          (id) => `
        <a href="#tea/${id}" data-tea="${id}">
          <canvas class="tin" width="380" height="340" aria-hidden="true" data-print="${id}"></canvas>
          <strong>${teas[id].name}</strong>
          <span>${teas[id].note}</span>
          <img src="assets/forward.svg" alt="">
        </a>`,
        )
        .join('')}
      </div>
    </div>`;
  for (const link of match.querySelectorAll('[data-tea]')) {
    link.onclick = (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selected = link.dataset.tea;
      openProduct(selected);
    };
  }
  reveal = setTimeout(
    () => {
      match.show();
      packages.show(match);
      match.scrollTop = 0;
      const focus = instant && history.state?.choice
        ? match.querySelector('[data-tea="' + selected + '"]')
        : $('#match .close');
      focus.focus({ preventScroll: true });
    },
    instant || reduced.matches ? 0 : 425,
  );
}
function clearSelection() {
  clearTimeout(reveal);
  packages.stop();
  match.close();
  if (history.state?.sign >= 0) history.replaceState({ map: true, sign: -1 }, '', location.href);
  map.classList.remove('chosen');
  buttons.forEach((b) => b.setAttribute('aria-pressed', false));
  if (active !== -1 && !map.inert) buttons[active].focus({ preventScroll: true });
  active = -1;
}
document.addEventListener('keydown', (event) => {
  if (panel.open || story.hidden) return;
  if (event.key === 'Escape' && active !== -1) clearSelection();
  if (!map.inert && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    const index = active < 0 ? position % 12 : active;
    select((index + (event.key === 'ArrowRight' ? 1 : -1) + 1200) % 12);
  }
});
document.addEventListener('click', (event) => {
  if (
    event.target.closest('#match [data-close]') ||
    (active !== -1 && event.target.closest('.scene') && !event.target.closest('.sign'))
  )
    clearSelection();
  if (event.target.closest('#panel [data-close]')) panel.close();
  const trigger = event.target.closest('[data-open]');
  if (trigger) openPanel(trigger.dataset.open);
});
panel.addEventListener('click', (e) => {
  const r = panel.getBoundingClientRect();
  if (
    e.target === panel &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    panel.close();
});

let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem('arkan-cart'));
  for (const id of Object.keys(teas))
    if (Number.isSafeInteger(saved?.[id]) && saved[id] > 0 && saved[id] <= 99) cart[id] = saved[id];
} catch {}
function updateCart() {
  $('.basket span').textContent = '(' + Object.values(cart).reduce((a, b) => a + b, 0) + ')';
  try {
    localStorage.setItem('arkan-cart', JSON.stringify(cart));
  } catch {}
}
updateCart();
const total = () => Object.keys(cart).reduce((sum, id) => sum + teas[id].price * cart[id], 0);
function add(id) {
  cart[id] = Math.min((cart[id] || 0) + 1, 99);
  updateCart();
  openPanel('cart');
}
function openPanel(type) {
  const titles = {
    catalog: 'Коллекция',
    about: 'О чайной',
    cart: 'Корзина',
    pay: 'Оплата',
    done: 'Заказ оформлен',
  };
  panel.className = type;
  let content;
  if (type === 'catalog') {
    content = `<div class="catalog-grid">${Object.entries(teas)
      .map(
        ([id, t]) => `
      <button data-item="${id}">${photo(t.photos[0])}<strong>${t.name}</strong><span>${t.kind} · ${money(t.price)}</span></button>`,
      )
      .join('')}</div>`;
  } else if (type === 'about') {
    content = `${photo('bowl', 'Чаша чая Аркан')}
      <p>В «Аркане» мы собираем коллекцию китайского чая для маленьких ежедневных ритуалов. У каждого сорта свой характер — от лёгкого жасминового аромата до густого вкуса тёмного шоколада.</p>
      <p>Начать знакомство можно со своего знака зодиака. Для каждого созвездия мы выбрали два чая. Реши, какой тебе ближе сегодня.</p>
      <button class="primary" data-map>Найти свой чай</button>`;
  } else if (type === 'cart') {
    content =
      total() === 0
        ? '<p>В корзине пока нет чая.</p><button class="primary" data-open="catalog">К коллекции</button>'
        : Object.entries(cart)
            .map(
              ([id, n]) => `
        <div class="row">${photo(teas[id].photos[0])}
          <div><button data-item="${id}">${teas[id].name}</button><small>50 г</small>
            <div class="quantity">
              <button data-delta="-1" data-id="${id}" aria-label="Уменьшить количество ${teas[id].name}">−</button>
              <span>${n}</span>
              <button data-delta="1" data-id="${id}" aria-label="Увеличить количество ${teas[id].name}" ${n === 99 ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <div><b>${money(teas[id].price * n)}</b><button class="remove" data-delta="${-n}" data-id="${id}">Удалить</button></div>
        </div>`,
            )
            .join('') +
          `
      <div class="sum">Итого <strong>${money(total())}</strong></div>
      <button class="primary" data-open="pay">Перейти к оплате</button>`;
  } else if (type === 'pay') {
    content = `<p>Демонстрационный заказ. Деньги не спишутся, и доставка не будет оформлена.</p>
      <div class="sum">К оплате <strong>${money(total())}</strong></div>
      <button class="primary" data-confirm>Оплатить ${money(total())}</button>
      <button class="secondary" data-open="cart">Вернуться в корзину</button>`;
  } else {
    content = `<p>Тестовая оплата прошла успешно. Списаний не было.</p><button class="primary" data-map>Выбрать ещё чай</button>`;
  }
  panel.innerHTML = closeButton + '<h2 id="panel-title">' + titles[type] + '</h2>' + content;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel.querySelector('.close').focus({ preventScroll: true });
  panel.querySelectorAll('[data-item]').forEach((b) => (b.onclick = () => openProduct(b.dataset.item)));
  panel.querySelectorAll('[data-delta]').forEach(
    (b) =>
      (b.onclick = () => {
        const { id, delta } = b.dataset;
        const offset = panel.scrollTop;
        cart[id] += Number(delta);
        if (!cart[id]) delete cart[id];
        updateCart();
        openPanel('cart');
        panel.scrollTop = offset;
        panel
          .querySelector('[data-id="' + id + '"][data-delta="' + delta + '"]')
          ?.focus({ preventScroll: true });
      }),
  );
  if ($('[data-confirm]'))
    $('[data-confirm]').onclick = () => {
      cart = {};
      updateCart();
      openPanel('done');
    };
  if ($('[data-map]'))
    $('[data-map]').onclick = () => {
      panel.close();
      if (story.hidden) {
        active = -1;
        goHome(true);
      } else findTea();
    };
}

function productPage(id) {
  const tea = teas[id];
  const labels = {
    violet: 'Банка Аркан с лиловым полумесяцем',
    tin: 'Цилиндрическая упаковка Аркан',
    tins: 'Чайная коллекция Аркан',
    set: 'Чай в маленьких банках Аркан',
    pour: 'Заваривание чая',
    bowl: 'Готовый чай в пиале',
  };
  product.innerHTML = `
    <button class="return"><img src="assets/back.svg" alt="">${active < 0 ? 'К коллекции' : 'К своему знаку'}</button>
    <div class="product-layout">
      <div class="gallery">
        <div class="main-photo">${photo(tea.photos[0], labels[tea.photos[0]])}
          ${arrow('back', 'Предыдущее фото')}${arrow('forward', 'Следующее фото')}
        </div>
        <div class="thumbs">${tea.photos.map((f, i) => `<button aria-pressed="${!i}">${photo(f, labels[f])}</button>`).join('')}</div>
      </div>
      <article>
        <p class="kicker">${tea.kind} · ${tea.origin}, Китай</p>
        <h1>${tea.name}</h1>
        <p>${tea.taste}</p>
        <h2>Состав</h2><p>${tea.ingredients}, 100%.</p>
        <h2>Как заваривать</h2><p>Прогрей чайник. Возьми 3 г чая на 200 мл воды при ${tea.heat} °C. Настаивай ${tea.time}, затем перелей чай в чашку.</p>
        <div class="price">${money(tea.price)} <small> / 50 г</small></div>
        <button class="primary">Добавить в корзину</button>
      </article>
    </div>`;
  let index = 0;
  const thumbs = [...document.querySelectorAll('.thumbs button')];
  function changePhoto(n) {
    index = (n + thumbs.length) % thumbs.length;
    const image = $('.main-photo > img');
    image.src = thumbs[index].firstChild.src;
    image.alt = thumbs[index].firstChild.alt;
    thumbs.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
  }
  thumbs.forEach((b, i) => (b.onclick = () => changePhoto(i)));
  $('.gallery [data-direction=back]').onclick = () => changePhoto(index - 1);
  $('.gallery [data-direction=forward]').onclick = () => changePhoto(index + 1);
  $('#product .primary').onclick = () => add(id);
  $('.return').onclick = () => (active < 0 ? openPanel('catalog') : goHome(true));
}

history.scrollRestoration = 'manual';
function openProduct(id) {
  panel.close();
  if (!story.hidden)
    history.replaceState({ map: active >= 0, sign: active, choice: selected }, '', location.href);
  history.pushState({}, '', '#tea/' + id);
  route();
}
function goHome(toMap) {
  history.pushState(
    { map: toMap, sign: toMap ? active : -1, choice: selected },
    '',
    location.pathname + location.search,
  );
  route();
}
function route() {
  cancelJourney();
  panel.close();
  clearTimeout(reveal);
  packages.stop();
  match.close();
  const id = location.hash.slice(5);
  const isProduct = location.hash.startsWith('#tea/') && Object.hasOwn(teas, id);
  product.hidden = !isProduct;
  story.hidden = isProduct;
  document.body.classList.toggle('shopping', isProduct);
  if (isProduct) {
    document.title = teas[id].name + ' — Аркан';
    productPage(id);
    scrollTo(0, 0);
  } else {
    document.title = 'Аркан — чай, предназначенный тебе';
    measure();
    const state = history.state;
    progress = state?.map ? 1 : 0;
    scrollTo(0, progress * scrollRange);
    cancelAnimationFrame(frame);
    render();
    if (state?.map && state.sign >= 0) select(state.sign, true);
    else clearSelection();
  }
}
$('.brand').onclick = (e) => {
  e.preventDefault();
  goHome(false);
};
// Open a shared sign with the same history state as a return from a tea page.
const entry = new URL(location.href);
const signNames = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];
const entrySign = signNames.indexOf(entry.searchParams.get('sign'));
if (entrySign >= 0 && !entry.hash) {
  entry.searchParams.delete('sign');
  history.replaceState({ map: true, sign: entrySign }, '', entry);
}
addEventListener('popstate', route);
route();
setTimeout(() => document.body.classList.add('visited'), 2200);
