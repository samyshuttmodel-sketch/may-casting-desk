# DRESSED BRAND — vitrine GitHub + Nuvemshop

Vitrine responsiva para a DRESSED BRAND, com checkout e gestão de pedidos preservados na Nuvemshop.

## Arquivos

- `index.html`: página inicial e navegação.
- `styles.css`: identidade visual editorial, responsividade e componentes.
- `app.js`: menu mobile, filtros acessíveis, busca sem distinção de acentos, ordenação e renderização do catálogo.
- `products.json`: produtos, preços observados, imagens e links individuais da loja oficial.

## Identidade visual

- Preto e off-white como base.
- Areia e tons naturais nas superfícies.
- Dourado discreto nos detalhes.
- Tipografia editorial e imagens originais do catálogo DRESSED BRAND.
- Layout responsivo para desktop e celular.

## Catálogo

Foram importados 58 registros únicos com título, preço exibido, imagem e link individual, após leitura das páginas públicas de listagem 1, 2 e 3 e deduplicação por ID. A captura do painel administrativo enviada em 05/12/2026 informa 84 produtos cadastrados. Portanto, a vitrine contém 58 de 84 registros (diferença de 26), e a importação ainda não deve ser considerada integral. O vídeo do Gerenciador de Catálogos enviado em 06/12/2026 foi usado para conferir nomes e preços visíveis de acessórios, roupas, óculos e looks de locação. Itens sem URL individual e imagem verificáveis não foram incluídos para evitar links ou fotos incorretos. Os preços são uma captura do momento da coleta e devem ser confirmados na página oficial antes da compra.

Loja oficial: https://dressedbrand2.lojavirtualnuvem.com.br/

Os preços e a disponibilidade podem mudar. A compra e a confirmação de estoque ocorrem na página do produto na Nuvemshop. A vitrine é uma apresentação externa; não mantém carrinho próprio nem replica dados de pagamento.

## Hospedagem

Projeto de prévia separado no Cloudflare Pages: `dressedbrand-preview`.
O projeto principal `dressedbrand` não deve ser alterado até a validação final.

## Validação

- GitHub Actions valida sintaxe JavaScript, estrutura e IDs do catálogo, links da loja e navegação da página de locação.
- A prévia Cloudflare Pages foi publicada com sucesso a partir da branch isolada.
- Acesso visual completo em dispositivos reais, conferência de todas as imagens e teste de navegação até a etapa anterior ao pagamento ainda precisam de verificação manual.
- Não há carrinho próprio: a compra e o checkout permanecem na Nuvemshop.


## Preview isolada

A prévia é publicada no projeto Cloudflare Pages `dressedbrand-preview`, conectado exclusivamente à branch `feature/dressed-brand-storefront`. O projeto Pages de produção `dressedbrand` permanece separado.
