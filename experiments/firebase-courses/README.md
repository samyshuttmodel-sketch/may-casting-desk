# Inscrições de cursos — experimento Firebase Emulator

> **Não usar em produção.** Este é um módulo isolado de experimento; não é importado pelo app nem altera sua configuração, Supabase, banco Firebase, regras ou deploy.

## O que implementa

- Cliente JavaScript sem dependências externas, usando a REST API do Firestore Emulator no `http://127.0.0.1:8080` por padrão.
- URL restrita a HTTP e IP literal de loopback (`127.0.0.1` ou `[::1]`), com porta explícita. Host remoto, DNS (`localhost` inclusive), outro projeto, credenciais em URL e opções de service account/admin são recusados.
- Project ID fixo: `demo-may-casting-desk`; coleção `course_enrollments`.
- `createEnrollment`, `listEnrollments` e `updateEnrollmentStatus`, cada um exigindo token de usuário passado pelo chamador. O módulo não emite nem armazena tokens e recusa entradas administrativas óbvias/claims administrativas detectáveis.
- Campos alinhados ao schema existente da inscrição: `full_name`, `birth_date`, `email`, `phone`, `course_track` (`adults`/`kids_teens`), dados do responsável, `guardian_consent`, `data_consent`, `availability`, `status`, `created_at` e `updated_at`. `staff_notes` não é aceito nem enviado. Status permitidos: `pendente`, `contatado`, `matriculado`, `lista_espera`, `recusado`.
- Validações locais de modalidade/faixa etária, responsável para menores, consentimento de dados obrigatório e início em `pendente`.

A correspondência segue as colunas e regras de validação descritas na migração `supabase/migrations/20261204000100_course_enrollments.sql` da branch base, mas **não** lê nem escreve no Supabase.

## Limitações de segurança importantes

Este código é somente uma amostra para dados fictícios no emulador. A validação do token é uma barreira contra uso acidental de credenciais administrativas, não autenticação/verificação criptográfica nem autorização. A REST API do emulador não prova que o token recebido representa um usuário legítimo. O Firebase Emulator existente pode negar todas as operações enquanto suas regras não forem configuradas; este experimento não altera nem contorna regras. Nenhuma proteção de dados em produção está implementada por este módulo.

Antes de qualquer uso real, é necessário projetar e revisar regras Firestore que limitem criação/leitura/atualização por identidade e papel, configurar Firebase Auth/admin no servidor de forma segura (sem chaves no cliente), tratar consentimento e dados de menores, e executar testes de segurança. Não apontar este módulo a produção.

## Testes

Requer Node.js 20+ (sem instalar dependências):

```sh
node --test experiments/firebase-courses/tests/*.test.cjs
```

Os testes usam apenas `fetch` falso e tokens/dados sintéticos; não requerem nem iniciam um emulador ou acesso a banco.
