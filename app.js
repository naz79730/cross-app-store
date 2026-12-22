// The page talks only to our own backend. The partner's API is called by the backend (/external).
const form = document.getElementById('form');
const fields = form.elements;
let api;

async function request(path, options) {
  const response = await fetch(api + path, options);
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || `Request failed (${response.status})`);
  return body;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function card(product) {
  const box = element('article', undefined, 'card');
  const price = Number(product.price);
  box.append(
    element('h3', product.name),
    element('p', product.category || ''),
    element('p', product.description || ''),
    element('p', Number.isFinite(price) ? `${price.toFixed(2)} PLN` : '', 'price'));
  return box;
}

function show(message) {
  document.getElementById('message').textContent = message;
}

function reset() {
  form.reset();
  fields.id.value = '';
}

async function loadLocal() {
  const list = document.getElementById('local');
  const products = await request('/products');
  list.replaceChildren(...products.map((product) => {
    const box = card(product);
    const edit = element('button', 'Edit');
    edit.onclick = () => {
      for (const key of ['id', 'name', 'category', 'price', 'description']) fields[key].value = product[key];
      form.scrollIntoView({ behavior: 'smooth' });
    };
    const remove = element('button', 'Delete', 'danger');
    remove.onclick = async () => {
      if (!confirm(`Delete "${product.name}"?`)) return;
      try {
        await request(`/products/${product.id}`, { method: 'DELETE' });
        show('Product deleted.');
        await loadLocal();
      } catch (error) {
        show(error.message);
      }
    };
    box.append(edit, ' ', remove);
    return box;
  }));
}

async function loadExternal() {
  const status = document.getElementById('external-status');
  const list = document.getElementById('external');
  status.textContent = 'Loading…';
  try {
    const result = await request('/external');
    list.replaceChildren(...result.items.map(card));
    status.textContent = result.available
      ? `${result.items.length} products from the supplier.`
      : 'The supplier is temporarily unavailable. Our own products still work.';
  } catch {
    list.replaceChildren();
    status.textContent = 'The supplier products could not be loaded.';
  }
}

form.onsubmit = async (event) => {
  event.preventDefault();
  const product = Object.fromEntries(new FormData(form));
  const id = product.id;
  delete product.id;
  product.price = Number(product.price);
  try {
    await request(id ? `/products/${id}` : '/products', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    });
    reset();
    show('Product saved.');
    await loadLocal();
  } catch (error) {
    show(error.message);
  }
};

document.getElementById('cancel').onclick = reset;

fetch('config.json')
  .then((response) => response.json())
  .then((config) => {
    api = config.apiUrl;
    document.getElementById('partner').href = config.partnerAppUrl;
    loadLocal().catch((error) => show(error.message));
    loadExternal();
  });
