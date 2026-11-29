const CART_KEY = 'form-field-cart';
const ORDER_KEY = 'form-field-last-order';
const money = value => `PKR ${Number(value).toLocaleString('en-PK')}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

async function api(path, options = {}) {
  const response = await fetch(`/api/${path}`, { credentials: 'same-origin', ...options });
  const type = response.headers.get('content-type') || '';
  const payload = type.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const detail = payload && typeof payload === 'object' ? payload.error : null;
    throw new Error(typeof detail === 'string' ? detail : detail?.message || 'The request could not be completed.');
  }
  return payload?.success === true && Object.hasOwn(payload, 'data') ? payload.data : payload;
}

function readCart() {
  try {
    const value = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function updateCartCount() {
  const count = readCart().reduce((total, item) => total + Number(item.quantity || 0), 0);
  document.querySelectorAll('[href="cart.html"]').forEach(link => {
    link.innerHTML = count ? `Cart <span class="badge text-bg-light">${count}</span> &rarr;` : 'Cart &rarr;';
  });
}

async function refreshAuthNavigation() {
  const nav = document.querySelector('header nav > div');
  if (!nav) return;
  const loginLink = nav.querySelector('a[href="login.html"]');
  const signupLink = nav.querySelector('a[href="signup.html"]');
  if (!loginLink || !signupLink) return;

  try {
    const result = await api('auth/me');
    const account = result.account;
    loginLink.textContent = `Hi, ${account.name}`;
    loginLink.href = '#account';
    signupLink.textContent = 'Log out';
    signupLink.href = '#logout';
    signupLink.className = 'btn btn-outline-dark btn-sm';
    signupLink.addEventListener('click', async event => {
      event.preventDefault();
      try {
        await api('auth/logout', { method: 'POST' });
        window.location.assign('index.html');
      } catch (error) {
        showMessage(error.message || 'Could not log out.', 'danger');
      }
    }, { once: true });
  } catch {
    // A visitor without a session should continue to see Log in and Sign up.
  }
}

function showMessage(message, type = 'success') {
  let box = document.querySelector('#store-message');
  if (!box) {
    box = document.createElement('div');
    box.id = 'store-message';
    box.className = 'container mt-3';
    box.setAttribute('role', 'status');
    document.querySelector('main')?.prepend(box);
  }
  box.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${escapeHtml(message)}<button type="button" class="btn-close" aria-label="Close"></button></div>`;
  box.querySelector('.btn-close').addEventListener('click', () => box.remove());
}

function addToCart(product) {
  const items = readCart();
  const existing = items.find(item => item.id === product.id);
  if (existing) existing.quantity = Math.min(99, Number(existing.quantity) + 1);
  else items.push({ ...product, quantity: 1 });
  saveCart(items);
  showMessage(`${product.name} added to your cart.`);
}

function openProductDetails(product) {
  document.querySelector('#product-dialog')?.remove();
  const dialog = document.createElement('div');
  dialog.id = 'product-dialog';
  dialog.className = 'position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3';
  dialog.style.cssText = 'z-index:1080;background:rgba(0,0,0,.55)';
  dialog.innerHTML = `
    <section class="bg-white rounded-4 shadow-lg overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" style="width:min(720px,100%);max-height:90vh;overflow:auto">
      <div class="d-flex justify-content-end p-3 pb-0"><button type="button" class="btn-close" data-close-details aria-label="Close product details"></button></div>
      <div class="row g-0 p-3 pt-0">
        <div class="col-md-5"><img class="img-fluid rounded-3 w-100" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></div>
        <div class="col-md-7 p-3 p-md-4">
          <p class="small text-success text-uppercase fw-semibold mb-2">${escapeHtml(product.category)}</p>
          <h2 id="product-dialog-title" class="h3">${escapeHtml(product.name)}</h2>
          <p class="text-secondary">${escapeHtml(product.description)}</p>
          <p class="fs-4 fw-bold">${money(product.price)}</p>
          <p class="small text-secondary">Product details from the live LAB10 catalogue.</p>
          <button type="button" class="btn btn-dark rounded-pill px-4" data-dialog-add>Add to cart</button>
        </div>
      </div>
    </section>`;
  document.body.append(dialog);
  const close = () => dialog.remove();
  dialog.querySelector('[data-close-details]').addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  dialog.querySelector('[data-dialog-add]').addEventListener('click', () => { addToCart(product); close(); });
  dialog.querySelector('[data-close-details]').focus();
  document.addEventListener('keydown', function escapeDialog(event) {
    if (event.key === 'Escape') { close(); document.removeEventListener('keydown', escapeDialog); }
  }, { once: true });
}

async function renderProducts() {
  const products = await api('products');
  const grid = document.querySelector('#products .row');
  if (!grid) return;
  grid.innerHTML = products.map(product => `
    <div class="col">
      <article class="card border-0 shadow-sm h-100 rounded-4 overflow-hidden">
        <img src="${escapeHtml(product.image)}" class="card-img-top img-fluid" width="360" height="300" alt="${escapeHtml(product.name)}">
        <div class="card-body p-4 d-flex flex-column">
          <p class="small text-secondary mb-2">${escapeHtml(product.category)}</p>
          <h3 class="h5">${escapeHtml(product.name)}</h3>
          <p class="small text-secondary flex-grow-1">${escapeHtml(product.description)}</p>
          <p class="fw-semibold mb-3">${money(product.price)}</p>
          <div class="d-flex flex-wrap gap-2 mt-auto">
            <button class="btn btn-outline-dark btn-sm rounded-pill px-3" type="button" data-view="${escapeHtml(product.id)}">View product</button>
            <button class="btn btn-dark btn-sm rounded-pill px-3" type="button" data-add="${escapeHtml(product.id)}">Add to cart +</button>
          </div>
        </div>
      </article>
    </div>`).join('');
  const count = document.querySelector('#products .d-flex > span');
  if (count) count.textContent = `${products.length} curated essentials`;
  grid.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    const product = products.find(item => item.id === button.dataset.view);
    if (product) openProductDetails(product);
  }));
  grid.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => {
    const product = products.find(item => item.id === button.dataset.add);
    if (product) addToCart(product);
  }));
}

function cartTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  const shipping = subtotal === 0 || subtotal >= 10000 ? 0 : 300;
  return { subtotal, shipping, total: subtotal + shipping };
}

function renderCartPage() {
  const main = document.querySelector('main');
  if (!main) return;
  const items = readCart();
  const totals = cartTotals(items);
  main.innerHTML = `<section class="container py-5">
    <h1 class="display-6 fw-semibold">Your cart</h1>
    <p class="text-secondary">Review your selected everyday essentials.</p>
    ${items.length ? `
      <div class="row g-4 mt-1">
        <div class="col-lg-8">${items.map(item => `
          <article class="bg-white border rounded-4 p-3 mb-3 d-flex flex-wrap align-items-center gap-3">
            <img src="${escapeHtml(item.image)}" width="100" height="90" class="rounded-3 object-fit-contain" alt="${escapeHtml(item.name)}">
            <div class="flex-grow-1"><h2 class="h6 mb-1">${escapeHtml(item.name)}</h2><p class="small text-secondary mb-0">${money(item.price)} each</p></div>
            <label class="small">Qty <input class="form-control form-control-sm mt-1" type="number" min="1" max="99" value="${item.quantity}" data-quantity="${escapeHtml(item.id)}" style="width:76px"></label>
            <strong>${money(item.price * item.quantity)}</strong>
            <button type="button" class="btn btn-outline-danger btn-sm" data-remove="${escapeHtml(item.id)}">Remove</button>
          </article>`).join('')}</div>
        <aside class="col-lg-4"><div class="card border-0 shadow-sm rounded-4"><div class="card-body p-4">
          <h2 class="h5 mb-3">Order summary</h2>
          <div class="d-flex justify-content-between mb-2"><span>Subtotal</span><span>${money(totals.subtotal)}</span></div>
          <div class="d-flex justify-content-between mb-3"><span>Delivery</span><span>${totals.shipping ? money(totals.shipping) : 'Free'}</span></div>
          <div class="d-flex justify-content-between border-top pt-3 fs-5"><strong>Total</strong><strong>${money(totals.total)}</strong></div>
          <a class="btn btn-dark w-100 rounded-pill mt-4" href="checkout.html">Continue to checkout &rarr;</a>
        </div></div></aside>
      </div>` : `
      <div class="bg-white rounded-4 border text-center p-5 mt-4"><p class="display-3 text-success">&#128717;</p><h2 class="h4">Your cart is waiting.</h2><p class="text-secondary">Choose a product from the collection to get started.</p><a class="btn btn-dark rounded-pill px-4" href="index.html#products">Browse products &rarr;</a></div>`}
  </section>`;
  main.querySelectorAll('[data-quantity]').forEach(input => input.addEventListener('change', () => {
    const quantity = Math.max(1, Math.min(99, Number(input.value) || 1));
    saveCart(readCart().map(item => item.id === input.dataset.quantity ? { ...item, quantity } : item));
    renderCartPage();
  }));
  main.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => {
    saveCart(readCart().filter(item => item.id !== button.dataset.remove));
    renderCartPage();
  }));
}

function renderCheckoutPage() {
  const main = document.querySelector('main');
  if (!main) return;
  const items = readCart();
  if (!items.length) {
    main.innerHTML = '<section class="container py-5"><h1 class="display-6">Your cart is empty</h1><p class="text-secondary">Add a product before checking out.</p><a class="btn btn-dark" href="index.html#products">Browse products</a></section>';
    return;
  }
  const totals = cartTotals(items);
  main.innerHTML = `<section class="container py-5">
    <h1 class="display-6 fw-semibold mb-2">Checkout</h1>
    <p class="text-secondary mb-4">A classroom demo only. No payment or shipment is processed.</p>
    <div class="row g-4">
      <div class="col-lg-7"><form id="checkout-form" class="card border-0 shadow-sm rounded-4 p-4">
        <h2 class="h5 mb-3">Contact and delivery</h2>
        <div class="row"><div class="col-md-6 mb-3"><label class="form-label" for="firstName">First name</label><input class="form-control" id="firstName" required></div><div class="col-md-6 mb-3"><label class="form-label" for="lastName">Last name</label><input class="form-control" id="lastName" required></div></div>
        <div class="mb-3"><label class="form-label" for="email">Email address</label><input class="form-control" id="email" type="email" required></div>
        <div class="mb-3"><label class="form-label" for="address">Street address</label><input class="form-control" id="address" required></div>
        <div class="row"><div class="col-md-6 mb-3"><label class="form-label" for="city">City</label><input class="form-control" id="city" required></div><div class="col-md-6 mb-3"><label class="form-label" for="postal">Postal code</label><input class="form-control" id="postal" required></div></div>
        <div class="form-check mb-4"><input class="form-check-input" id="demoAgree" type="checkbox" required><label class="form-check-label small" for="demoAgree">I understand this is a sample order and no payment will be taken.</label></div>
        <button class="btn btn-dark rounded-pill py-3" type="submit">Place demo order &rarr;</button>
        <a class="link-secondary small mt-3" href="cart.html">Back to cart</a>
      </form></div>
      <aside class="col-lg-5"><div class="card border-0 shadow-sm rounded-4"><div class="card-body p-4"><h2 class="h5 mb-3">Order summary</h2>
        ${items.map(item => `<div class="d-flex justify-content-between small mb-2"><span>${escapeHtml(item.name)} × ${item.quantity}</span><span>${money(item.price * item.quantity)}</span></div>`).join('')}
        <hr><div class="d-flex justify-content-between mb-2"><span>Subtotal</span><span>${money(totals.subtotal)}</span></div><div class="d-flex justify-content-between mb-3"><span>Delivery</span><span>${totals.shipping ? money(totals.shipping) : 'Free'}</span></div><div class="d-flex justify-content-between fs-5"><strong>Total</strong><strong>${money(totals.total)}</strong></div>
      </div></div></aside>
    </div>
  </section>`;
  main.querySelector('#checkout-form').addEventListener('submit', event => {
    event.preventDefault();
    const order = {
      reference: `FF-${Date.now().toString().slice(-8)}`,
      customer: [main.querySelector('#firstName').value.trim(), main.querySelector('#lastName').value.trim()].join(' '),
      email: main.querySelector('#email').value.trim(),
      address: [main.querySelector('#address').value.trim(), main.querySelector('#city').value.trim(), main.querySelector('#postal').value.trim()].join(', '),
      items,
      totals,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    saveCart([]);
    location.href = 'confirmation.html';
  });
}

function renderConfirmationPage() {
  const main = document.querySelector('main');
  if (!main) return;
  let order;
  try { order = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null'); } catch { order = null; }
  if (!order) {
    main.innerHTML = '<section class="container py-5 text-center"><h1 class="display-6">No recent order found</h1><p class="text-secondary">Your demo order will appear here after checkout.</p><a class="btn btn-dark" href="index.html#products">Browse products</a></section>';
    return;
  }
  main.innerHTML = `<section class="container py-5"><div class="mx-auto bg-white border rounded-4 p-4 p-md-5 text-center" style="max-width:720px">
    <p class="display-3 text-success">&#10003;</p><p class="small text-success text-uppercase fw-semibold">Order received</p><h1 class="display-6 fw-semibold">Thanks, ${escapeHtml(order.customer)}.</h1>
    <p class="text-secondary">Your classroom demo order has been recorded in this browser. No payment was processed.</p>
    <div class="bg-light rounded-3 p-3 my-4 text-start"><div class="d-flex justify-content-between"><span class="text-secondary">Order reference</span><strong>${escapeHtml(order.reference)}</strong></div><div class="d-flex justify-content-between mt-2"><span class="text-secondary">Email</span><strong>${escapeHtml(order.email)}</strong></div></div>
    <div class="text-start mb-3">${order.items.map(item => `<div class="d-flex justify-content-between py-2 border-bottom"><span>${escapeHtml(item.name)} × ${item.quantity}</span><strong>${money(item.price * item.quantity)}</strong></div>`).join('')}</div>
    <div class="d-flex justify-content-between fs-5 mb-4"><strong>Total</strong><strong>${money(order.totals.total)}</strong></div>
    <a class="btn btn-dark rounded-pill px-4" href="index.html#products">Continue shopping</a>
  </div></section>`;
}

function setupAuth() {
  const form = document.querySelector('form');
  const page = location.pathname.split('/').pop();
  if (!form || !['login.html', 'signup.html'].includes(page)) return;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const originalLabel = button?.textContent;
    if (button) { button.disabled = true; button.textContent = 'Please wait…'; }

    try {
      const payload = {
        email: form.querySelector('#email')?.value.trim(),
        password: form.querySelector('#password')?.value,
      };
      if (page === 'signup.html') payload.name = form.querySelector('#fullName')?.value.trim();
      const result = await api(`auth/${page === 'signup.html' ? 'signup' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      showMessage(`Welcome ${result.account.name}. Your account is ready.`, 'success');
      window.location.assign('index.html');
    } catch (error) {
      showMessage(error.message || 'Authentication failed. Please try again.', 'danger');
    } finally {
      if (button) { button.disabled = false; button.textContent = originalLabel; }
    }
  });
}

async function init() {
  const page = location.pathname.split('/').pop() || 'index.html';
  updateCartCount();
  await refreshAuthNavigation();
  if (page === 'index.html') await renderProducts();
  else if (page === 'cart.html') renderCartPage();
  else if (page === 'checkout.html') renderCheckoutPage();
  else if (page === 'confirmation.html') renderConfirmationPage();
  else if (page === 'login.html' || page === 'signup.html') setupAuth();
}

init().catch(error => {
  console.error(error);
  showMessage(error.message || 'Something went wrong while loading the store.', 'danger');
});
