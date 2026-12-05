# DRESSED BRAND — vitrine GitHub + Nuvemshop

Vitrine responsiva para a DRESSED BRAND, com checkout e gestão de pedidos preservados na Nuvemshop.

## Arquivos

- `index.html`: página inicial e navegação.
- `styles.css`: identidade visual editorial, responsividade e componentes.
- `app.js`: menu mobile, filtros e renderização do catálogo.
- `products.json`: produtos, preços observados, imagens e links individuais da loja oficial.

## Identidade visual

- Preto e off-white como base.
- Areia e tons naturais nas superfícies.
- Dourado discreto nos detalhes.
- Tipografia editorial e imagens originais do catálogo DRESSED BRAND.
- Layout responsivo para desktop e celular.

## Catálogo

Foram importados 58 registros únicos com título, preço exibido, imagem e link individual, após leitura das páginas públicas de listagem 1, 2 e 3 e deduplicação por ID. A Nuvemshop informa 59 produtos cadastrados; um registro ainda precisa ser reconciliado com o catálogo completo antes de declarar a importação integral. Os preços são uma captura do momento da coleta e devem ser confirmados na página oficial antes da compra.

Loja oficial: https://dressedbrand2.lojavirtualnuvem.com.br/

Os preços e a disponibilidade podem mudar. A compra e a confirmação de estoque ocorrem na página do produto na Nuvemshop. A vitrine é uma apresentação externa; não mantém carrinho próprio nem replica dados de pagamento.

## Hospedagem

Projeto de prévia separado no Cloudflare Pages: `dressedbrand-preview`.
O projeto principal `dressedbrand` não deve ser alterado até a validação final.

## Validação pendente

- Confirmar a renderização de todas as imagens e do logotipo.
- Testar os links individuais de todos os produtos.
- Menu móvel e filtro de categoria ÓCULOS testados em viewport de 390 px; o filtro exibiu exatamente os 2 produtos dessa categoria.
- Pendente: adicionar produto ao carrinho e avançar até a etapa anterior ao pagamento, sem concluir pedido real.
- Validar preços e estoque no checkout.


## Preview isolada

A prévia é publicada no projeto Cloudflare Pages `dressedbrand-preview`, conectado exclusivamente à branch `feature/dressed-brand-storefront`. O projeto Pages de produção `dressedbrand` permanece separado.
