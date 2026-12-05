# Registro do backup: cursos da May Company

Data: 05/12/2026. Cópia do projeto a partir da versão principal 79aa9e3521b708192dda697912b0b870c681c95c, com os documentos deste backup adicionados depois. Esta cópia é uma branch do mesmo repositório, não é uma cópia independente.

## Alterações e decisões
- Página de cursos em src/routes/inscricao-cursos.tsx: botões levam diretamente aos formulários públicos do Google, sem banco de dados no fluxo dos cursos.
- Preparação para o Mercado Internacional: https://forms.gle/aDjnrYx9nTtGn1RR6
- Crianças e adolescentes: https://docs.google.com/forms/d/e/1FAIpQLSd_3AXAgAB65xOZZQhV8EXH4lxjy3HTYCw-PTvYr4qAmxNRvg/viewform
- Kids & Teens: certificado de conclusão ao final do curso. Valor informado para o curso: R$ 150 à vista via Pix ou 2 parcelas de R$ 75 no cartão, separadamente da descrição.
- Formulário Kids: dados básicos da criança/adolescente e responsável, autorização e ciência, sem solicitação de fotos ou CPF. Dados guardados até o fim do curso; a exclusão das respostas no Google Forms é manual.
- A política de desistência deve respeitar os direitos legais e precisa de validação jurídica.
- Título na página corrigido para Modelos Kids & Teens; texto de apresentação ajustado.
- Alterações da página anteriores foram incorporadas pelo PR #29. A alteração de escrita foi salva em main.
- A prévia exibiu os dois links corretos, certificado e a escrita corrigida. Publicação em endereço definitivo não foi confirmada.

## Experimento anterior preservado
O arquivo teste-firebase-anterior.patch preserva um commit local de teste anterior, que não foi integrado ao fluxo atual. O uso de Firebase não é necessário nem previsto para os formulários atuais. A branch principal e outras branches existentes permanecem como histórico do projeto.

## Limites do backup
O código e este registro estão no GitHub. Os formulários, configurações, permissões e eventuais respostas ficam no Google Forms e não foram copiados para este backup. Não há credenciais nem respostas pessoais neste registro. Um backup independente exigiria uma segunda cópia fora deste repositório.
