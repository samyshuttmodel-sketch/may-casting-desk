const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");
const productGrid = document.querySelector("#product-grid");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const searchInput = document.querySelector("#product-search");
const sortSelect = document.querySelector("#product-sort");
const catalogCount = document.querySelector("#catalog-count");
const OFFICIAL_STORE = "https://dressedbrand2.lojavirtualnuvem.com.br/";

menuButton?.addEventListener("click", () => {
  const expanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!expanded));
  navigation?.classList.toggle("is-open", !expanded);
});
navigation?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  navigation.classList.remove("is-open");
  menuButton?.setAttribute("aria-expanded", "false");
}));

let allProducts = [];
let activeFilter = "all";
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function safeProductUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "dressedbrand2.lojavirtualnuvem.com.br" ? url.href : OFFICIAL_STORE;
  } catch {
    return OFFICIAL_STORE;
  }
}
function normalizeSearch(value) {
  return String(value ?? "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR");
}
function categoryLabel(category) {
  return category === "clothing" ? "ROUPAS" : category === "eyewear" ? "ÓCULOS" : "ACESSÓRIOS";
}
function priceValue(value) {
  const normalized = String(value ?? "").replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}
function renderProducts() {
  if (!productGrid) return;
  const term = normalizeSearch((searchInput?.value || "").trim());
  let visible = allProducts.filter((product) => {
    const matchesCategory = activeFilter === "all" || product.category === activeFilter;
    const matchesSearch = !term || normalizeSearch(product.name).includes(term);
    return matchesCategory && matchesSearch;
  });
  const sort = sortSelect?.value || "featured";
  if (sort === "name-asc") visible.sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"));
  if (sort === "price-asc") visible.sort((a, b) => priceValue(a.price) - priceValue(b.price));
  if (sort === "price-desc") visible.sort((a, b) => priceValue(b.price) - priceValue(a.price));
  if (catalogCount) catalogCount.textContent = visible.length === 1 ? "1 produto encontrado" : visible.length + " produtos encontrados";
  productGrid.innerHTML = visible.map((product) => {
    const name = safeText(product.name);
    const url = safeText(safeProductUrl(product.url));
    const image = safeText(/^https:\/\//i.test(product.image || "") ? product.image : "");
    return `
      <article class="product-card">
        <a class="product-photo" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Ver ${name} na loja oficial">
          ${image ? `<img src="${image}" alt="${name}" loading="lazy" decoding="async" onerror="this.hidden=true;this.parentElement.classList.add('image-unavailable')">` : '<span class="image-placeholder">DRESSED BRAND</span>'}
        </a>
        <div class="product-info">
          <p class="product-category">${categoryLabel(product.category)}</p>
          <h2>${name}</h2>
          <p class="product-price">${safeText(product.price)}</p>
          <a class="product-buy" href="${url}" target="_blank" rel="noopener noreferrer">VER PRODUTO NA LOJA ↗</a>
        </div>
      </article>`;
  }).join("");
  if (!visible.length) productGrid.innerHTML = '<p class="loading-message">Nenhum produto corresponde à busca. Tente outro nome ou categoria.</p>';
}
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter || "all";
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    renderProducts();
  });
});
document.querySelectorAll("[data-category-filter]").forEach((link) => {
  link.addEventListener("click", () => {
    activeFilter = link.dataset.categoryFilter || "all";
    filterButtons.forEach((item) => {
      const selected = item.dataset.filter === activeFilter;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    renderProducts();
  });
});
searchInput?.addEventListener("input", renderProducts);
sortSelect?.addEventListener("change", renderProducts);

fetch("./products.json")
  .then((response) => {
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
    return response.json();
  })
  .then((products) => {
    if (!Array.isArray(products)) throw new Error("Formato de catálogo inválido.");
    allProducts = products;
    renderProducts();
  })
  .catch(() => {
    if (productGrid) productGrid.innerHTML = '<p class="loading-message">Não foi possível carregar os produtos. Acesse a loja oficial para consultar o catálogo completo.</p>';
    if (catalogCount) catalogCount.textContent = "Catálogo indisponível no momento";
  });
const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());
