# Painel financeiro administrativo — plano

## O que já existe (verificado nesta inspeção)
- Papéis: enum `app_role` (admin, booker, model) em `user_roles`; funções `has_role` e `is_staff` (admin+booker). Sessão em `src/lib/session.ts`.
- Administradores hoje: existe **1** conta admin e **nenhuma** conta booker. A conta admin **não** é nenhum dos e-mails modelostar@hotmail.com / modelosstar@hotmail.com. Nenhum dos dois está autorizado.
- Já existe a tela `/financeiro` (`src/routes/_authenticated/financeiro.tsx`), visível no menu só para admin, com lançamentos de entrada/saída, marcar pago, editar, excluir e CSV.
- Tabela `finance_entries` existe no banco, com RLS e 4 políticas só para admin (`has_role(..., 'admin')`). Tem 1 lançamento. Não tem vínculo com booking, casting ou modelo, e não aparece nos tipos gerados (o código usa `as any`).
- `bookings` já guarda cachê, % comissão, valor da agência, líquido do modelo, forma e prazo de pagamento. Há 0 bookings.
- Histórico de migrations no banco registra só as entradas 1 e 2. Os arquivos 0002–0006 estão pendentes ou já aplicados fora do histórico, e há dois arquivos com prefixo 0005. Isso bloqueia o fluxo normal de migrations.

## Riscos de segurança encontrados
1. **Bookers veem dados financeiros**: a política de `bookings` libera tudo para `is_staff` (admin+booker), e `/relatorios` mostra o "Resumo financeiro" para bookers.
2. **Modelos veem o próprio booking inteiro**, inclusive comissão e valor da agência (só o próprio, nunca o de outro modelo).
3. A tela `/financeiro` verifica o papel só pelo menu. Os dados estão protegidos pelo banco, mas a página em si não mostra "acesso restrito".

## Decisões necessárias
- **D1 Quem é admin financeiro**: (a) manter só o papel `admin` existente (recomendado, sem papel novo), ou (b) criar uma permissão financeira separada para bookers específicos. Confirme também se os dois e-mails devem virar admin. Isso exige que as contas existam e que você autorize a gravação, feita uma a uma, nunca por código fixo.
- **D2 Bookers e valores dos bookings**: ocultar ou não de bookers a comissão, o valor da agência e o líquido (no booking e em Relatórios).
- **D3 O que o modelo vê**: só o cachê e o líquido a receber (recomendado), ou o booking completo como hoje.
- **D4 Histórico de migrations**: precisa ser resolvido antes de qualquer mudança no banco. Opções: reparar com a ferramenta de histórico, que registra o que já existe sem executar SQL, ou desativar arquivos que não se aplicam, com a sua aprovação.

## Mudanças de banco propostas (uma migration, depois de D4)
- `finance_entries`: novas colunas opcionais `booking_id`, `casting_id` e `model_id` (chaves estrangeiras com índice) e `status` (previsto/pago/cancelado, com padrão). As categorias passam a incluir cachê, repasse ao modelo, comissão, maquiagem, fotógrafo, estúdio, transporte e outros.
- Nova tabela `finance_payments` (lançamento, data, valor, método, observação, criado por) para pagamentos parciais. RLS só para admin, nos mesmos moldes das políticas atuais.
- Conforme D2/D3: restringir as colunas financeiras de `bookings`, por uma view ou função segura que devolva os valores só a admin, mantendo para o modelo apenas o próprio líquido.
- Não há alteração nem apagamento de dados existentes.

## Frontend (reaproveitando o layout atual)
- `financeiro.tsx`: proteção na própria página (`Restricted` se não for admin) e abas Visão geral, Lançamentos, Prestadores e Relatório.
- Visão geral: recebido, a receber, a pagar a modelos, a pagar a prestadores e comissão do período.
- Filtros por período, status, modelo e casting, guardados na URL.
- Diálogo "Registrar pagamento" (data, valor, método, observação), com saldo calculado.
- Botão "Gerar lançamentos do booking": cria a entrada do cliente, o repasse ao modelo e a comissão a partir do booking.
- `relatorios.tsx`: o bloco financeiro aparece só para admin (se D2 confirmar).
- Cálculos em `src/lib/finance.ts`, com testes.

## Sequência
1. Resolver o histórico de migrations (D4) e confirmar no banco.
2. Aplicar a migration financeira e verificar as políticas pela consulta e pelo linter.
3. Fazer o frontend, os cálculos e os testes (`src/test/finance.test.ts`: saldo, comissão, repasse, totais por período).
4. Testar no navegador como admin (acesso total), booker e modelo (bloqueados), checar o build, fazer o commit. Sem publicar.
