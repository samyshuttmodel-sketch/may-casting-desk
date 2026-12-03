# Ponte Google Sheets — inscrições de cursos May Company

Esta pasta contém o ponto de partida técnico para conectar o Toqi à planilha e, depois, ao May Casting Desk.

## O que está pronto neste PR
- Script Google Apps Script para receber inscrições por POST.
- Gravação nas abas existentes: `Mercado Internacional` e `Kids & Teens`.
- Leitura autenticada por curso para consumo servidor-servidor.
- Validação dos campos obrigatórios e dos dados de responsável para menores.
- Idempotência por `submission_id`: reenvios com o mesmo ID não criam outra linha.
- Verificação dos cabeçalhos antes de gravar; não reescreve nem apaga linhas existentes.

## O que ainda depende de configuração externa
1. O proprietário da planilha precisa adicionar o conteúdo de `google-apps-script/Code.gs` em um projeto Apps Script vinculado à planilha.
2. Em **Configurações do projeto → Propriedades do script**, criar `BRIDGE_TOKEN` com um segredo aleatório forte.
3. Implantar como **Aplicativo da Web**, executar como proprietário e limitar o acesso conforme as opções disponíveis na conta.
4. Enviar ao suporte Toqi a URL de implantação e confirmar se o formulário suporta webhook POST com JSON e ID estável por resposta.
5. Configurar no Toqi o mapeamento para `course_track` (`adults` ou `kids_teens`) e os demais campos esperados.

## Contrato de entrada

POST JSON para a URL de implantação com `?key=...`:

```json
{
  "submission_id": "ID-unico-fornecido-pelo-Toqi",
  "course_track": "kids_teens",
  "full_name": "Nome fictício",
  "birth_date": "2012-04-20",
  "email": "teste@example.com",
  "phone": "11999990000",
  "guardian_name": "Responsável fictício",
  "guardian_phone": "11999990001",
  "guardian_relation": "Mãe",
  "guardian_consent": true,
  "data_consent": true
}
```

Para adultos, use `course_track: "adults"`; `guardian_*` não é necessário e `availability` é opcional.

## Leitura pelo painel

GET na mesma URL com `?key=...` e `&course=adults` ou `&course=kids_teens`. Essa chamada deve ocorrer somente no servidor do May Casting Desk; o token nunca deve ser incluído no JavaScript do navegador.

## Limites conhecidos / segurança
- O código exige `submission_id` estável do Toqi. Sem esse campo, não é possível garantir deduplicação segura em reenvios.
- A chave via parâmetro de URL é uma limitação do endpoint Apps Script; trate a URL completa como segredo, não a compartilhe em mensagens públicas nem em código cliente. Se Toqi oferecer autenticação por cabeçalho e um receptor server-side dedicado, preferir essa opção.
- Não há integração ativa até que o Toqi confirme suporte a webhook, a implantação seja feita e os segredos sejam configurados.
- Não usar dados reais de menores em testes; usar apenas dados fictícios.
- Este script não altera dados existentes. Ele apenas valida cabeçalhos e acrescenta novas linhas.
- A leitura do painel e a atualização de status ainda exigem configuração server-side e revisão do ambiente de hospedagem. Não ativar em produção neste PR.
