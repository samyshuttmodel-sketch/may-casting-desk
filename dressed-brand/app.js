const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");
const productGrid = document.querySelector("#product-grid");
const filterButtons = [...document.querySelectorAll("[data-filter]")];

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
function categoryLabel(category) {
  return category === "clothing" ? "ROUPAS" : category === "eyewear" ? "ÓCULOS" : "ACESSÓRIOS";
}
function renderProducts(filter = "all") {
  if (!productGrid) return;
  const visible = allProducts.filter((product) => filter === "all" || product.category === filter);
  productGrid.innerHTML = visible.map((product) => `
    <article class="product-card">
      <a class="product-photo" href="${product.url}" target="_blank" rel="noopener" aria-label="Ver ${product.name} na loja oficial">
        <img src="${product.image}" alt="${product.name}" loading="lazy" decoding="async">
      </a>
      <div class="product-info">
        <p class="product-category">${categoryLabel(product.category)}</p>
        <h2>${product.name}</h2>
        <p class="product-price">${product.price}</p>
        <a class="product-buy" href="${product.url}" target="_blank" rel="noopener">VER PRODUTO NA LOJA ↗</a>
      </div>
    </article>`).join("");
  if (!visible.length) productGrid.innerHTML = '<p class="loading-message">Nenhum produto encontrado nesta categoria.</p>';
}
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    renderProducts(button.dataset.filter || "all");
  });
});
document.querySelectorAll("[data-category-filter]").forEach((link) => {
  link.addEventListener("click", () => {
    const filter = link.dataset.categoryFilter || "all";
    filterButtons.forEach((item) => item.classList.toggle("is-active", item.dataset.filter === filter));
    renderProducts(filter);
  });
});
fetch("./products.json")
  .then((response) => {
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
    return response.json();
  })
  .then((products) => {
    allProducts = products;
    renderProducts();
  })
  .catch(() => {
    if (productGrid) productGrid.innerHTML = '<p class="loading-message">Não foi possível carregar os produtos. Acesse a loja oficial para consultar o catálogo completo.</p>';
  });
const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

// Catalog cards always link to the corresponding official Nuvemshop product page.
