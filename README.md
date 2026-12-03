# May Casting Desk

Crie uma aplicação full-stack funcional chamada MAY CASTING DESK para a May Company, em português brasileiro, com design premium editorial minimalista, responsiva e mobile-first. É uma plataforma real de gestão de modelos, castings e bookings, não apenas um protótipo visual.

Comece pelo núcleo operacional funcional e estruture o código para expansão: autenticação e permissões; cadastro self-service de modelos; aprovação pelo Booker; banco de modelos com busca e filtros; castings abertos e privados; inscrições e convites; seleção e shortlist; bookings. Crie um dashboard administrativo com métricas reais e seção "O que precisa da minha atenção hoje", além de uma área individual do modelo.

Papéis:
1) ADMIN/BOOKER: acesso administrativo a modelos, aprovações, castings, inscrições, convites, seleção, bookings, documentos, notificações e relatórios.
2) MODELO: acesso somente aos próprios dados, perfil, materiais, documentos e oportunidades em que participa. Nunca pode acessar dados ou documentos privados de outros modelos.

Cadastro do modelo:
- Nome completo e nome artístico
- Foto de perfil
- Data de nascimento e idade calculada automaticamente
- Altura
- Medidas: busto/tórax, cintura, quadril
- Manequim e calçado
- Cidade e estado
- Instagram e WhatsApp
- Categorias múltiplas: fashion, comercial, editorial, runway/passarela, beauty, e-commerce, plus size, kids, teens, lifestyle, fitness, influencer, ator, figurante e outros
- Materiais: polaroids, fotos profissionais, composite, vídeo de apresentação e vídeo de passarela
- Documentos privados: RG, CPF, DRT se possuir, passaporte para maiores de 18 anos, alvará, autorizações, contratos e outros.
Cadastro inicia como PENDENTE DE APROVAÇÃO. Admin pode aprovar, reprovar ou solicitar ajustes. Modelos aprovados passam a integrar o banco e podem ver oportunidades compatíveis. Alterações relevantes de perfil podem ficar aguardando revisão. Arquivos devem ser armazenados com acesso privado. Apenas administradores autorizados podem ver documentos. Não mostrar documentos a modelos. Calcular idade a partir da data de nascimento; para menores de 18, mostrar alerta MENOR DE IDADE e campos/controles para responsável legal, autorizações e alvará, com revisão administrativa.

Dashboard Booker:
Métricas: total de modelos, aprovados, cadastros pendentes, castings ativos, inscrições pendentes, convites sem resposta, bookings confirmados e documentos pendentes. Atalhos: Novo Casting, Novo Modelo, Selecionar Modelos, Criar Booking, Pendências e Mensagens. Mostrar tarefas que precisam de atenção, com links diretos.

Banco de modelos:
Galeria em cards com foto, nome artístico, idade, altura, cidade, categorias e status. Busca e filtros por nome, idade, gênero quando necessário ao casting, altura, cidade, estado, manequim, categoria, calçado, medidas, disponibilidade, status e documentação. Seleção múltipla, favoritos e comparação lado a lado. Respeitar permissões.

Castings:
Formulário com nome, cliente, marca, produtora, tipo de trabalho, descrição/briefing, perfil desejado, requisitos (gênero quando aplicável, faixa etária, altura mínima/máxima, manequim), cidade, local, data, horário, cachê, forma de pagamento, prazo de inscrição, observações e anexos/referências. Tipos: fashion, campanha, editorial, e-commerce, desfile, comercial, beauty, vídeo, publicidade, evento, figurante e outros.
Dois modos:
- Aberto: modelos aprovados e elegíveis veem o casting, leem requisitos, prazo e detalhes autorizados, inscrevem-se e informam disponibilidade. Booker vê inscritos e pode selecionar, reprovar, reservar, solicitar materiais ou enviar mensagem.
- Privado: Booker convida um ou vários modelos individualmente ou em grupo; modelo aceita, recusa, informa indisponibilidade ou solicita informações.
Status do casting: rascunho, aberto, convites enviados, inscrições abertas, em seleção, selecionados, reserva, finalizado e cancelado.
Status individual: inscrito, convite recebido, aguardando resposta, disponível, indisponível, selecionado, pré-selecionado, reserva, reprovado, confirmado e contratado. Modelo vê apenas seu próprio status.

Seleção/shortlist:
Separar selecionados, reservas, aguardando e reprovados. Permitir marcar favoritos, comparar, ordenar, montar shortlist, exportar seleção e apresentar candidatos ao cliente.

Bookings:
Transformar modelo selecionado em booking. Campos: cliente, marca, projeto, modelo, data, horário de chegada e trabalho, local/endereço, contato, cachê, comissão, valor líquido do modelo, forma e prazo de pagamento, roupa, beleza, produção, transporte, alimentação, briefing, observações e contrato. Comissão configurável por job e cálculo automático (exemplo de referência 30% agência / 70% modelo, mas percentual editável). Status: pré-booking, aguardando confirmação, confirmado, em andamento, realizado, aguardando pagamento, pago e cancelado.

Área do modelo:
Dashboard com completude do perfil, materiais faltantes, documentação pendente e oportunidades. Mostrar castings abertos, convites, prazo, briefing, cachê quando permitido, status, próximos trabalhos, histórico e notificações. Permitir atualizar perfil, materiais e disponibilidade.

Mensagens e notificações internas:
Notificações para modelos sobre convites, castings compatíveis, seleção, reserva, reprovação, mudanças, instruções, bookings e documentação. Notificações para Booker sobre novos cadastros, inscrições, respostas aos convites, documentos e alterações. Criar modelos de mensagens para convite, confirmação, seleção, reserva, reprovação, instruções, lembretes e solicitação de documentos. Comunicação sempre vinculada ao casting/booking quando aplicável.

Calendário:
Visões dia/semana/mês com castings, bookings, eventos, prazos e confirmações; abrir detalhes ao clicar.

Relatórios:
Modelos por categoria/cidade/faixa etária, castings, seleções, bookings, cachês, comissão e pagamentos pendentes.

Segurança e arquitetura:
Use Supabase para autenticação, PostgreSQL e Storage privado. Configure Row Level Security de verdade em todas as tabelas com dados pessoais e profissionais. Admin acessa somente conforme papel autorizado; modelo acessa e altera apenas seu próprio perfil e seus próprios registros de participação. Documentos nunca ficam em bucket público; use URLs assinadas de curta duração e valide autorização no servidor. Não exponha RG, CPF, passaporte, endereço ou dados de responsáveis em telas públicas. Não invente dados de modelos: use estados vazios e dados demonstrativos claramente marcados como demonstração. Implemente consentimento e controles adequados para dados de menores, minimizando coleta e restringindo acesso.

Entregue primeiro uma versão funcional do fluxo central: autenticação, onboarding de modelo, aprovação, perfil, banco de modelos, criação de casting aberto/privado, candidatura/convite e confirmação de disponibilidade. Em seguida implemente bookings, notificações, calendário e relatórios. Garanta navegação consistente, validação de formulários, feedback de sucesso/erro, estados vazios, loading e tratamento de erros. Crie o schema do banco, relacionamentos, índices e políticas RLS necessários. Não simule salvamento: formulários devem persistir dados. Se alguma integração ou configuração depender de ação do usuário, explique o que falta e não alegue que está conectado.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fe790a87-4b44-40bb-b475-2c31ee04b356).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
