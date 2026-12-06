import fs from "node:fs/promises";

const storeId = process.env.NUVEMSHOP_STORE_ID;
const accessToken = process.env.NUVEMSHOP_ACCESS_TOKEN;
const storeDomain = process.env.NUVEMSHOP_STORE_DOMAIN || "dressedbrand2.lojavirtualnuvem.com.br";
const userAgent = process.env.NUVEMSHOP_USER_AGENT || "DRESSED BRAND Catalog Sync (https://github.com/samyshuttmodel-sketch/may-casting-desk)";
const apiVersion = "2025-03";
const outputPath = "dressed-brand/products.json";

if (!storeId || !accessToken) {
  throw new Error("Configure os GitHub Actions Secrets NUVEMSHOP_STORE_ID e NUVEMSHOP_ACCESS_TOKEN antes de executar.");
}

const oldProducts = JSON.parse(await fs.readFile(outputPath, "utf8"));
const oldById = new Map(oldProducts.map((p) => [String(p.id), p]));

function localized(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return value.pt || value["pt-BR"] || value.es || value.en || Object.values(value)[0] || "";
}

function categoryOf(product, previous) {
  if (previous?.category) return previous.category;
  const categories = (product.categories || []).map((c) => localized(c.name || c));
  const text = (categories.join(" ") + " " + localized(product.name)).toLocaleLowerCase("pt-BR");
  if (/óculos|oculos|eyewear|armação|armacao/.test(text)) return "eyewear";
  if (/acess|colar|brinco|pulseira|cinto|choker|bolsa|anel|broche|lenço|lenco/.test(text)) return "accessories";
  return "clothing";
}

function productUrl(handle) {
  const slug = localized(handle);
  if (!slug) throw new Error("Produto sem handle; não será gerado link presumido.");
  return `https://${storeDomain}/produtos/${encodeURIComponent(slug)}/`;
}

async function fetchPage(page) {
  const url = new URL(`https://api.nuvemshop.com.br/${apiVersion}/${storeId}/products`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", "200");
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": userAgent,
      Accept: "application/json"
    }
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Nuvemshop API respondeu HTTP ${response.status}: ${detail}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Resposta inesperada da API: lista de produtos não encontrada.");
  return data;
}

const apiProducts = [];
for (let page = 1; ; page++) {
  const batch = await fetchPage(page);
  apiProducts.push(...batch);
  if (batch.length < 200) break;
  if (page >= 100) throw new Error("Limite de 100 páginas atingido; interrompendo para evitar sincronização incompleta.");
}

const normalized = apiProducts.map((product) => {
  const id = String(product.id);
  const previous = oldById.get(id);
  const name = localized(product.name);
  const handle = product.handle;
  const variant = (product.variants || []).find((v) => v.price != null) || product.variants?.[0];
  const priceValue = variant?.promotional_price || variant?.price || product.price;
  const priceNumber = Number(priceValue);
  const price = Number.isFinite(priceNumber)
    ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: product.currency || "BRL" }).format(priceNumber)
    : String(priceValue || "");
  const image = product.images?.[0]?.src || product.images?.[0]?.url || "";
  if (!name || !image || !handle || !price) {
    throw new Error(`Produto ${id} incompleto (nome, preço, handle ou imagem ausente). Nada será gravado.`);
  }
  const imageUrl = new URL(image);
  if (imageUrl.protocol !== "https:") throw new Error(`Imagem sem HTTPS no produto ${id}.`);
  return {
    id,
    name,
    price,
    url: productUrl(handle),
    image,
    category: categoryOf(product, previous)
  };
});

const ids = new Set();
for (const p of normalized) {
  if (ids.has(p.id)) throw new Error(`ID duplicado recebido da API: ${p.id}`);
  ids.add(p.id);
  const url = new URL(p.url);
  if (url.hostname !== storeDomain || url.protocol !== "https:") throw new Error(`URL fora da loja oficial: ${p.url}`);
}

if (normalized.length === 0) throw new Error("A API retornou zero produtos; catálogo existente preservado.");
await fs.writeFile(outputPath, JSON.stringify(normalized, null, 2) + "\n", "utf8");
console.log(`Catálogo sincronizado: ${normalized.length} produtos da Nuvemshop.`);
