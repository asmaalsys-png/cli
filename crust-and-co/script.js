/* ==========================================================================
   Crust & Co. — site logic
   --------------------------------------------------------------------------
   PRICES & MENU DATA: edit the MENU and BUILDER objects below.
   All prices are in Saudi riyals (SAR). The menu, the builder and the cart
   read prices from here, so a change shows up everywhere on the next load.
   ========================================================================== */

const CURRENCY = 'SAR';

/* ---------- Signature pizzas (price = SAR, medium 30 cm) ---------- */
const MENU = [
  {
    id: 'margherita',
    name: 'Margherita',
    price: 39,
    description: 'San Marzano tomato sauce, fresh mozzarella, basil and a drizzle of extra-virgin olive oil.',
    image: 'images/margherita.jpg',
    tags: ['Vegetarian', 'Classic'],
  },
  {
    id: 'pepperoni',
    name: 'Pepperoni Classic',
    price: 49,
    description: 'A generous layer of beef pepperoni over golden mozzarella and our slow-cooked tomato sauce.',
    image: 'images/pepperoni.jpg',
    tags: ['Best Seller'],
  },
  {
    id: 'bbq-chicken',
    name: 'BBQ Chicken',
    price: 54,
    description: 'Smoky BBQ sauce, grilled chicken, red onion, mozzarella and fresh coriander.',
    image: 'images/bbq-chicken.jpg',
    tags: [],
  },
  {
    id: 'garden-veggie',
    name: 'Garden Veggie',
    price: 45,
    description: 'Mushrooms, bell peppers, black olives, red onion and cherry tomatoes on mozzarella.',
    image: 'images/garden-veggie.jpg',
    tags: ['Vegetarian'],
  },
  {
    id: 'four-cheese',
    name: 'Four Cheese',
    price: 52,
    description: 'Mozzarella, cheddar, parmesan and creamy gorgonzola on a light garlic cream base.',
    image: 'images/four-cheese.jpg',
    tags: ['Vegetarian'],
  },
  {
    id: 'spicy-diavola',
    name: 'Spicy Diavola',
    price: 51,
    description: 'Pepperoni, sliced jalapeños, chilli flakes and mozzarella for those who like it hot.',
    image: 'images/spicy-diavola.jpg',
    tags: ['Spicy'],
  },
];

/* ---------- Build Your Own options (SAR) ---------- */
const BUILDER = {
  sizes: [
    { id: 'small', name: 'Small', detail: '25 cm · serves 1', price: 29, scale: 0.8 },
    { id: 'medium', name: 'Medium', detail: '30 cm · serves 2', price: 39, scale: 0.9 },
    { id: 'large', name: 'Large', detail: '35 cm · serves 3–4', price: 49, scale: 1 },
  ],
  crusts: [
    { id: 'classic', name: 'Classic Hand-Tossed', detail: 'Soft, airy and golden', price: 0 },
    { id: 'thin', name: 'Thin & Crispy', detail: 'Light with a crunchy bite', price: 0 },
    { id: 'stuffed', name: 'Cheese-Stuffed Crust', detail: 'Mozzarella baked into the edge', price: 8 },
    { id: 'gluten-free', name: 'Gluten-Free', detail: 'Rice & tapioca flour base', price: 6 },
  ],
  toppings: [
    { id: 'extra-cheese', name: 'Extra Mozzarella', price: 6 },
    { id: 'pepperoni', name: 'Pepperoni', price: 8 },
    { id: 'grilled-chicken', name: 'Grilled Chicken', price: 9 },
    { id: 'mushrooms', name: 'Mushrooms', price: 5 },
    { id: 'bell-peppers', name: 'Bell Peppers', price: 4 },
    { id: 'red-onions', name: 'Red Onions', price: 3 },
    { id: 'black-olives', name: 'Black Olives', price: 4 },
    { id: 'jalapenos', name: 'Jalapeños', price: 4 },
    { id: 'cherry-tomatoes', name: 'Cherry Tomatoes', price: 4 },
    { id: 'fresh-basil', name: 'Fresh Basil', price: 3 },
  ],
  defaults: { size: 'medium', crust: 'classic', toppings: [] },
};

/* ---------- Delivery ---------- */
const DELIVERY_FEE = 10;
const FREE_DELIVERY_FROM = 150;

const STORAGE_KEY = 'crustco-cart-v1';

/* ==========================================================================
   Helpers
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);

function formatPrice(amount) {
  return `${CURRENCY} ${amount.toFixed(2)}`;
}

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const findById = (list, id) => list.find((entry) => entry.id === id);

/* ==========================================================================
   Cart state (persisted in localStorage)
   Items store ids and choices only; prices are looked up from MENU/BUILDER
   whenever the cart is rendered.
   ========================================================================== */

let cart = loadCart();

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    // Drop anything that no longer matches the menu (e.g. a removed pizza).
    return parsed
      .filter((item) => item && Number.isInteger(item.qty) && item.qty > 0 && describeItem(item))
      .map((item) => ({ ...item, qty: Math.min(item.qty, 99) }));
  } catch (error) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    /* Storage can be unavailable (private mode); the cart still works for this visit. */
  }
}

/** Returns display info and the current unit price for a cart item, or null if invalid. */
function describeItem(item) {
  if (item.type === 'menu') {
    const pizza = findById(MENU, item.id);
    if (!pizza) return null;
    return {
      name: pizza.name,
      details: 'Medium · 30 cm',
      unitPrice: pizza.price,
      image: pizza.image,
    };
  }
  if (item.type === 'custom') {
    const config = describeCustom(item);
    if (!config) return null;
    return {
      name: 'Custom Pizza',
      details: config.summary,
      unitPrice: config.price,
      image: `images/builder-base-${config.crust.id}.webp`,
    };
  }
  return null;
}

function describeCustom({ size, crust, toppings }) {
  const sizeOpt = findById(BUILDER.sizes, size);
  const crustOpt = findById(BUILDER.crusts, crust);
  if (!sizeOpt || !crustOpt || !Array.isArray(toppings)) return null;
  const toppingOpts = toppings.map((id) => findById(BUILDER.toppings, id));
  if (toppingOpts.some((t) => !t)) return null;
  const price = sizeOpt.price + crustOpt.price + toppingOpts.reduce((sum, t) => sum + t.price, 0);
  const toppingText = toppingOpts.length ? toppingOpts.map((t) => t.name).join(', ') : 'No extra toppings';
  return {
    size: sizeOpt,
    crust: crustOpt,
    toppings: toppingOpts,
    price,
    summary: `${sizeOpt.name} · ${crustOpt.name} · ${toppingText}`,
  };
}

function addToCart(entry) {
  const existing = cart.find((item) => item.key === entry.key);
  if (existing) {
    existing.qty = Math.min(existing.qty + 1, 99);
  } else {
    cart.push({ ...entry, qty: 1 });
  }
  saveCart();
  renderCart();
  bumpCount();
}

function changeQty(key, delta) {
  const item = cart.find((entry) => entry.key === key);
  if (!item) return;
  item.qty = Math.min(item.qty + delta, 99);
  if (item.qty <= 0) {
    cart = cart.filter((entry) => entry.key !== key);
  }
  saveCart();
  renderCart();
}

function removeItem(key) {
  cart = cart.filter((entry) => entry.key !== key);
  saveCart();
  renderCart();
}

function cartTotals() {
  let count = 0;
  let subtotal = 0;
  cart.forEach((item) => {
    const info = describeItem(item);
    if (!info) return;
    count += item.qty;
    subtotal += info.unitPrice * item.qty;
  });
  const delivery = count === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  return { count, subtotal, delivery, total: subtotal + delivery };
}

/* ==========================================================================
   Menu
   ========================================================================== */

function renderMenu() {
  const grid = $('[data-menu-grid]');
  grid.innerHTML = MENU.map((pizza) => {
    const tags = pizza.tags
      .map((tag) => {
        const cls = tag === 'Vegetarian' ? 'tag-veg' : tag === 'Spicy' ? 'tag-spicy' : tag === 'Best Seller' ? 'tag-best' : '';
        return `<li class="tag ${cls}">${escapeHTML(tag)}</li>`;
      })
      .join('');
    return `
      <li>
        <article class="pizza-card" aria-labelledby="pizza-${pizza.id}">
          <div class="pizza-card-media">
            <img src="${pizza.image}" alt="${escapeHTML(pizza.name)} pizza" width="960" height="720" loading="lazy">
            ${tags ? `<ul class="pizza-tags" aria-label="Tags">${tags}</ul>` : ''}
          </div>
          <div class="pizza-card-body">
            <h3 id="pizza-${pizza.id}">${escapeHTML(pizza.name)}</h3>
            <p>${escapeHTML(pizza.description)}</p>
            <div class="pizza-card-footer">
              <p class="price" aria-label="Price ${formatPrice(pizza.price)}"><small>${CURRENCY}</small>${pizza.price.toFixed(2)}</p>
              <button type="button" class="btn btn-primary" data-add="${pizza.id}" aria-label="Add ${escapeHTML(pizza.name)} to cart">Add to Cart</button>
            </div>
          </div>
        </article>
      </li>`;
  }).join('');

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    const pizza = findById(MENU, button.dataset.add);
    if (!pizza) return;
    addToCart({ key: `menu:${pizza.id}`, type: 'menu', id: pizza.id });
    showToast(`${pizza.name} added to your cart.`);
  });
}

/* ==========================================================================
   Build Your Own
   ========================================================================== */

const CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function renderBuilder() {
  const form = $('[data-builder-form]');
  const pizzaEl = $('[data-builder-pizza]');

  $('[data-options="size"]').innerHTML = BUILDER.sizes.map((size) => `
    <label class="option">
      <input type="radio" name="size" value="${size.id}" ${size.id === BUILDER.defaults.size ? 'checked' : ''}>
      <span class="option-card option-card-stack">
        <span class="option-name">${escapeHTML(size.name)}</span>
        <span class="option-desc">${escapeHTML(size.detail)}</span>
        <span class="option-price">${formatPrice(size.price)}</span>
      </span>
    </label>`).join('');

  $('[data-options="crust"]').innerHTML = BUILDER.crusts.map((crust) => `
    <label class="option">
      <input type="radio" name="crust" value="${crust.id}" ${crust.id === BUILDER.defaults.crust ? 'checked' : ''}>
      <span class="option-card">
        <span class="option-card-stack">
          <span class="option-name">${escapeHTML(crust.name)}</span>
          <span class="option-desc">${escapeHTML(crust.detail)}</span>
        </span>
        <span class="option-price">${crust.price ? `+${formatPrice(crust.price)}` : 'Included'}</span>
      </span>
    </label>`).join('');

  $('[data-options="toppings"]').innerHTML = BUILDER.toppings.map((topping) => `
    <label class="option">
      <input type="checkbox" name="toppings" value="${topping.id}" ${BUILDER.defaults.toppings.includes(topping.id) ? 'checked' : ''}>
      <span class="option-card">
        <span class="option-label">
          <span class="option-check">${CHECK_SVG}</span>
          <span class="option-name">${escapeHTML(topping.name)}</span>
        </span>
        <span class="option-price">+${formatPrice(topping.price)}</span>
      </span>
    </label>`).join('');

  // Visual topping layers, stacked over the crust image.
  BUILDER.toppings.forEach((topping) => {
    const img = document.createElement('img');
    img.src = `images/topping-${topping.id}.webp`;
    img.alt = '';
    img.width = 800;
    img.height = 800;
    img.className = 'topping-layer';
    img.dataset.topping = topping.id;
    pizzaEl.appendChild(img);
  });

  form.addEventListener('change', updateBuilder);
  form.addEventListener('reset', () => {
    // Wait for the browser to restore default checked states first.
    requestAnimationFrame(updateBuilder);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const choice = readBuilder();
    const config = describeCustom(choice);
    if (!config) return;
    const key = `custom:${choice.size}|${choice.crust}|${[...choice.toppings].sort().join(',')}`;
    addToCart({ key, type: 'custom', ...choice, toppings: [...choice.toppings].sort() });
    showToast(`Custom ${config.size.name} pizza added to your cart.`);
  });

  updateBuilder();
}

function readBuilder() {
  const form = $('[data-builder-form]');
  const data = new FormData(form);
  return {
    size: data.get('size') || BUILDER.defaults.size,
    crust: data.get('crust') || BUILDER.defaults.crust,
    toppings: data.getAll('toppings'),
  };
}

let lastBuilderPrice = null;

function updateBuilder() {
  const choice = readBuilder();
  const config = describeCustom(choice);
  if (!config) return;

  const priceEl = $('[data-builder-price]');
  priceEl.textContent = formatPrice(config.price);
  if (lastBuilderPrice !== null && lastBuilderPrice !== config.price) {
    const wrap = priceEl.parentElement;
    wrap.classList.remove('flash');
    void wrap.offsetWidth; // restart the animation
    wrap.classList.add('flash');
  }
  lastBuilderPrice = config.price;

  $('[data-builder-detail]').textContent = config.summary;
  $('[data-builder-caption]').textContent = `${config.size.name} (${config.size.detail.split(' · ')[0]}) · ${config.crust.name}`;

  $('[data-builder-base]').src = `images/builder-base-${config.crust.id}.webp`;
  $('[data-builder-pizza]').style.transform = `scale(${config.size.scale})`;
  document.querySelectorAll('.topping-layer').forEach((layer) => {
    layer.classList.toggle('is-on', choice.toppings.includes(layer.dataset.topping));
  });
}

/* ==========================================================================
   Cart rendering
   ========================================================================== */

function renderCart() {
  const list = $('[data-cart-list]');
  const empty = $('[data-cart-empty]');

  // Remember which cart control had focus so keyboard users keep their place.
  const active = document.activeElement;
  const focusInfo = active && list.contains(active)
    ? { key: active.closest('[data-key]')?.dataset.key, action: active.dataset.action, index: [...list.children].indexOf(active.closest('li')) }
    : null;

  list.innerHTML = cart.map((item) => {
    const info = describeItem(item);
    if (!info) return '';
    const name = escapeHTML(info.name);
    return `
      <li class="cart-item" data-key="${escapeHTML(item.key)}">
        <img class="cart-item-img" src="${info.image}" alt="" width="76" height="76">
        <div class="cart-item-info">
          <h3 class="cart-item-name">${name}</h3>
          <p class="cart-item-details">${escapeHTML(info.details)}</p>
          <p class="cart-item-unit">${formatPrice(info.unitPrice)} each</p>
        </div>
        <div class="qty" role="group" aria-label="Quantity for ${name}">
          <button type="button" data-action="decrease" aria-label="Decrease quantity of ${name}">&minus;</button>
          <output aria-live="polite" aria-label="Quantity">${item.qty}</output>
          <button type="button" data-action="increase" aria-label="Increase quantity of ${name}" ${item.qty >= 99 ? 'disabled' : ''}>+</button>
        </div>
        <div class="cart-item-end">
          <span class="cart-item-total">${formatPrice(info.unitPrice * item.qty)}</span>
          <button type="button" class="remove-btn" data-action="remove" aria-label="Remove ${name} from cart">Remove</button>
        </div>
      </li>`;
  }).join('');

  const totals = cartTotals();
  empty.hidden = totals.count > 0;
  list.hidden = totals.count === 0;

  $('[data-cart-items]').textContent = totals.count;
  $('[data-cart-subtotal]').textContent = formatPrice(totals.subtotal);
  $('[data-cart-delivery]').textContent = totals.delivery === 0 && totals.count > 0 ? 'Free' : formatPrice(totals.delivery);
  $('[data-cart-total]').textContent = formatPrice(totals.total);

  const note = $('[data-delivery-note]');
  if (totals.count === 0 || totals.subtotal >= FREE_DELIVERY_FROM) {
    note.textContent = totals.count ? 'You have unlocked free delivery!' : `Free delivery on orders over ${formatPrice(FREE_DELIVERY_FROM)}.`;
  } else {
    note.textContent = `Add ${formatPrice(FREE_DELIVERY_FROM - totals.subtotal)} more for free delivery.`;
  }

  // Header counter
  const countEl = $('[data-cart-count]');
  countEl.textContent = totals.count;
  $('.cart-link').setAttribute('aria-label', `Cart, ${totals.count} ${totals.count === 1 ? 'item' : 'items'}`);

  if (totals.count > 0) hideCartAlert();

  // Restore focus after re-rendering.
  if (focusInfo) {
    const row = focusInfo.key ? list.querySelector(`[data-key="${CSS.escape(focusInfo.key)}"]`) : null;
    let target = row ? row.querySelector(`[data-action="${focusInfo.action}"]`) : null;
    if (target && target.disabled) target = row.querySelector('[data-action="decrease"]');
    if (!target) {
      const rows = list.children;
      const next = rows[Math.min(focusInfo.index, rows.length - 1)];
      target = next ? next.querySelector('[data-action="remove"]') : $('[data-place-order]');
    }
    target?.focus();
  }
}

function bumpCount() {
  const el = $('[data-cart-count]');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function setupCartEvents() {
  $('[data-cart-list]').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const key = button.closest('[data-key]').dataset.key;
    const item = cart.find((entry) => entry.key === key);
    const name = item ? describeItem(item)?.name : '';
    if (button.dataset.action === 'increase') changeQty(key, 1);
    if (button.dataset.action === 'decrease') {
      changeQty(key, -1);
      if (!cart.find((entry) => entry.key === key)) showToast(`${name} removed from your cart.`);
    }
    if (button.dataset.action === 'remove') {
      removeItem(key);
      showToast(`${name} removed from your cart.`);
    }
  });

  $('[data-clear-cart]').addEventListener('click', () => {
    if (!cart.length) {
      showCartAlert('Your cart is already empty.');
      return;
    }
    cart = [];
    saveCart();
    renderCart();
    showToast('Your cart has been cleared.');
  });

  $('[data-place-order]').addEventListener('click', placeOrder);
}

function showCartAlert(message) {
  const alert = $('[data-cart-alert]');
  alert.textContent = message;
  alert.hidden = false;
  alert.classList.remove('shake');
  void alert.offsetWidth;
  alert.classList.add('shake');
}

function hideCartAlert() {
  const alert = $('[data-cart-alert]');
  alert.hidden = true;
  alert.textContent = '';
}

/* ==========================================================================
   Checkout
   ========================================================================== */

function placeOrder() {
  const totals = cartTotals();
  if (totals.count === 0) {
    showCartAlert('Your cart is empty. Please add at least one pizza before placing your order.');
    return;
  }

  const dialog = $('[data-order-dialog]');
  const orderNumber = `CC-${Math.floor(100000 + Math.random() * 900000)}`;
  const eta = new Date(Date.now() + 35 * 60 * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  $('[data-order-number]').textContent = `#${orderNumber}`;
  $('[data-order-eta]').textContent = eta;
  $('[data-order-lines]').innerHTML = cart.map((item) => {
    const info = describeItem(item);
    if (!info) return '';
    return `
      <li>
        <span>
          <span class="order-line-name">${item.qty} &times; ${escapeHTML(info.name)}</span>
          <span class="order-line-details">${escapeHTML(info.details)}</span>
        </span>
        <span class="order-line-price">${formatPrice(info.unitPrice * item.qty)}</span>
      </li>`;
  }).join('');
  $('[data-order-totals]').innerHTML = `
    <div><dt>Subtotal</dt><dd>${formatPrice(totals.subtotal)}</dd></div>
    <div><dt>Delivery</dt><dd>${totals.delivery ? formatPrice(totals.delivery) : 'Free'}</dd></div>
    <div class="totals-grand"><dt>Total paid on delivery</dt><dd>${formatPrice(totals.total)}</dd></div>`;

  // The order is placed: empty the cart.
  cart = [];
  saveCart();
  renderCart();

  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  $('[data-order-close]').focus();
}

function setupDialog() {
  const dialog = $('[data-order-dialog]');
  $('[data-order-close]').addEventListener('click', () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    location.hash = 'menu';
    $('#menu').focus({ preventScroll: true });
  });
  // Close when the backdrop is clicked.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

/* ==========================================================================
   Navigation, toast & misc.
   ========================================================================== */

function setupNav() {
  const toggle = $('.nav-toggle');
  const nav = $('#primary-nav');
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.visually-hidden').textContent = open ? 'Close menu' : 'Open menu';
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Move keyboard focus to the section a nav link points to.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.getAttribute('href').slice(1));
    if (target && target.tagName === 'SECTION') {
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  });
}

let toastTimer;
function showToast(message) {
  const toast = $('[data-toast]');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

// Keep carts in sync between open tabs.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    cart = loadCart();
    renderCart();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  $('[data-year]').textContent = new Date().getFullYear();
  renderMenu();
  renderBuilder();
  setupCartEvents();
  setupDialog();
  setupNav();
  renderCart();
});
