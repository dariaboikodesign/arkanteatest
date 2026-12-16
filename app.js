const $ = (selector) => document.querySelector(selector);
const story = $('#story'),
  scene = $('.scene'),
  map = $('.map'),
  orbit = $('.orbit');
const hero = $('.hero'),
  cup = $('.vessel'),
  surface = $('.surface'),
  flash = $('.flash');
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
  width,
  height,
  startWidth;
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
  button.innerHTML = '<span><b aria-hidden="true">&#' + (9800 + i) + ';&#xfe0e;</b>' + name + '</span>';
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
  width = scene.clientWidth;
  height = scene.clientHeight;
  startWidth = cup.offsetWidth;
  scrollRange = Math.max(1, story.offsetHeight - innerHeight);
  requestRender();
}

// At the close-up, align the ceramic surface with the projected ellipse of the rim.
function render() {
  frame = null;
  if (story.hidden) return;
  const target = clamp(scrollY / scrollRange);
  progress += (target - progress) * (reduced.matches ? 1 : 0.155);
  if (Math.abs(target - progress) < 0.0004) progress = target;
  else requestRender();
  const p = reduced.matches ? +(progress > 0.4) : progress;
  const zoom = phase(p, 0, 0.44),
    turn = phase(p, 0.4, 0.73);
  const distance = Math.max(height * 1.787, width * 1.155);
  const scale = 1 + (distance / startWidth - 1) * zoom;
  // The rim in the first view is inclined by 67° and its centre is 14% above the image centre.
  const pitch = 67 * (1 - turn);
  const lift = height * 0.026 * zoom;
  cup.style.transform = 'translate(-50%,-50%) translateY(-' + lift + 'px) scale(' + scale + ')';
  $('.rise').style.transform =
    'rotateX(' +
    pitch +
    'deg) scaleY(' +
    1 / Math.cos((67 * Math.PI) / 180) +
    ') rotate(' +
    -3 * turn +
    'deg)';
  cup.style.opacity = 1 - phase(p, 0.58, 0.72);
  hero.style.opacity = 1 - phase(p, 0.32, 0.49);
  hero.inert = p > 0.32;
  $('.hint').style.visibility = p > 0.09 ? 'hidden' : 'visible';
  surface.style.transform = 'translate(-50%,-50%) scale(' + (1 + 0.14 * (1 - turn)) + ')';
  surface.style.opacity = phase(p, 0.55, 0.7);
  flash.style.opacity = 0.74 * Math.sin(Math.PI * phase(p, 0.49, 0.73));
  map.style.opacity = phase(p, 0.61, 0.79);
  $('.lines').style.transform =
    'translate(-50%,-50%) scale(' + (0.82 + 0.18 * phase(p, 0.61, 0.94)) + ')';
  map.inert = p < 0.86;
  buttons.forEach((button, i) => {
    const appear = phase(p, 0.72 + i * 0.014, 0.844 + i * 0.014);
    button.style.scale = 0.67 + 0.33 * appear;
    button.style.visibility = appear ? 'visible' : 'hidden';
    if (appear < 1) button.style.opacity = appear;
    else button.style.removeProperty('opacity');
  });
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
  const duration = 1800 * (1 - progress);
  function advance(now) {
    const t = clamp((now - start) / duration);
    scrollTo(0, from + (scrollRange - from) * t);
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
        <button data-tea="${id}" aria-pressed="${id === selected}">
          <strong>${teas[id].name}</strong><span>${teas[id].note}</span>
        </button>`,
        )
        .join('')}
      </div>
      <button class="primary">Заказать чай</button>
    </div>`;
  match.querySelectorAll('[data-tea]').forEach(
    (btn) =>
      (btn.onclick = () => {
        selected = btn.dataset.tea;
        match.querySelectorAll('[data-tea]').forEach((b) => b.setAttribute('aria-pressed', btn === b));
      }),
  );
  $('#match .primary').onclick = () => openProduct(selected);
  reveal = setTimeout(
    () => {
      match.show();
      match.scrollTop = 0;
      $('#match .close').focus({ preventScroll: true });
    },
    instant || reduced.matches ? 0 : 425,
  );
}
function clearSelection() {
  clearTimeout(reveal);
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
addEventListener('popstate', route);
route();
setTimeout(() => document.body.classList.add('visited'), 2200);
