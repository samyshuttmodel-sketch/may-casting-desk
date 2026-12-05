# Integração Toqi — status e contrato técnico

## Estado atual

A integração com Toqi está **bloqueada de forma intencional até existir documentação oficial de API, webhook ou conector de banco de dados**. Não há endpoint, método de autenticação, payload ou mecanismo de leitura/escrita confirmado neste repositório.

A página pública da Toqi apresenta o produto como um assistente pessoal que conecta serviços de terceiros (por exemplo, Gmail, Google Calendar, Outlook e WhatsApp). Isso não constitui, por si só, uma API pública de armazenamento para aplicações externas.

A Política de Privacidade da Toqi informa que dados de serviços de terceiros podem ser recuperados sob demanda e que esses dados não são armazenados permanentemente no banco de dados da Toqi. Também informa que o aplicativo não pode ser usado por menores de 18 anos. Portanto, **não enviar dados de inscrições, especialmente dados de crianças e adolescentes, para a conta pessoal Toqi**.

Referências públicas consultadas:
- https://www.toqi.life/pt-br
- https://www.toqi.life/privacy

## Arquitetura implementada no May Casting Desk

- A interface pública dos cursos usa `src/lib/course-enrollment-gateway.ts` para criar inscrições.
- A área administrativa usa o mesmo gateway para listar inscrições e atualizar status.
- O gateway define o contrato `CourseEnrollmentGateway` (`create`, `list`, `updateStatus`).
- O provedor ativo permanece Supabase; nenhuma credencial nova foi adicionada ao código.
- O formulário não conhece o fornecedor de armazenamento. Uma futura implementação pode trocar o provedor sem reescrever a interface.
- A implementação Toqi deve ser feita no servidor, nunca no navegador, caso a Toqi publique uma API compatível.

## Requisitos para habilitar um adaptador Toqi

Antes de implementar, obter documentação oficial que confirme:

1. API/webhook suportado para integrações de terceiros e termos de uso.
2. Endpoint de produção e ambiente de testes.
3. Método de autenticação, rotação de credenciais e assinatura/verificação de webhooks.
4. Operações de escrita e leitura; estrutura de dados e limites de payload.
5. Identificador idempotente para impedir inscrições duplicadas.
6. Retenção, exportação, exclusão e localização dos dados.
7. Controles de acesso, trilha de auditoria e tratamento de dados pessoais.
8. Permissão expressa para uso com dados de inscrições de cursos; dados de menores devem permanecer fora da Toqi salvo confirmação jurídica e técnica explícita de adequação.

## Critério de aceite

A integração só pode ser marcada como concluída após:
- teste automatizado do contrato;
- cadastro de teste em cada curso;
- confirmação de persistência no provedor aprovado;
- leitura do cadastro pela área administrativa;
- atualização de status e confirmação da alteração;
- verificação de que nenhum segredo aparece no bundle do navegador, logs ou commits.

Até cumprir todos os critérios, o estado deve permanecer **“Toqi não conectada; provedor atual: Supabase”**.
