-- Add the expanded May Company message library.
-- Idempotent: existing templates with the same category and title are preserved.
insert into public.message_templates (kind, title, body)
select v.kind, v.title, v.body
from (values
  ('convite', 'Convite para trabalho', 'Olá {nome}! Temos uma oportunidade de trabalho com a marca {marca}, em {data}, na cidade de {local}. O perfil solicitado é {perfil}. O cachê previsto é {cache}. Você tem disponibilidade e interesse? Por favor, responda até {prazo}.'),
  ('confirmacao', 'Confirmação de disponibilidade', 'Olá {nome}! Recebemos sua disponibilidade para {casting}. Para confirmar sua participação, responda esta mensagem com: CONFIRMO. Caso tenha alguma restrição de horário ou deslocamento, avise a equipe agora.'),
  ('selecao', 'Seleção condicionada à aprovação do cliente', 'Olá {nome}! Seu perfil foi encaminhado e está em avaliação para {casting}. A seleção final depende da aprovação do cliente. Assim que tivermos retorno, entraremos em contato.'),
  ('instrucoes', 'Orientações para o dia do trabalho', 'Olá {nome}! Reforçando as orientações para {casting}: chegada às {horario}, no endereço {endereco}. Leve documento com foto e vá com cabelo e pele preparados conforme o briefing. Não se atrase e avise a produção se houver qualquer imprevisto.'),
  ('lembrete', 'Lembrete de horário e endereço', 'Olá {nome}! Lembrete do trabalho {casting}: data {data}, chegada às {horario}, local {endereco}. Confirme o recebimento desta mensagem e planeje o deslocamento com antecedência.'),
  ('documentos', 'Pendência de material do perfil', 'Olá {nome}! Para manter seu perfil atualizado e apto para apresentações, precisamos receber: {documentos}. Envie os arquivos pela sua área no MAY CASTING DESK até {prazo}. Se já enviou, desconsidere esta mensagem.'),
  ('documentos', 'Solicitação de polaroids atualizadas', 'Olá {nome}! Precisamos atualizar suas polaroids para apresentação aos clientes. Envie fotos recentes, sem filtros e com boa iluminação: rosto de frente, corpo inteiro, meio corpo e rosto sorrindo. Use roupas básicas e enquadramento simples.'),
  ('reserva', 'Atualização sobre lista de reserva', 'Olá {nome}! Você permanece na lista de reserva de {casting}. A vaga ainda não foi confirmada. Caso haja alteração na seleção, a equipe entrará em contato. Mantenha sua disponibilidade até {data_limite}.'),
  ('reprovacao', 'Retorno após avaliação do cliente', 'Olá {nome}! Obrigado(a) por participar da seleção de {casting}. O cliente optou por seguir com outro perfil nesta oportunidade. Seu material permanece em nossa base para futuras apresentações compatíveis.'),
  ('geral', 'Alteração de data ou horário', 'Olá {nome}! Houve uma atualização em {casting}. A nova informação é: {alteracao}. Por favor, confirme se continua disponível. Se a mudança impedir sua participação, avise a equipe o quanto antes.'),
  ('geral', 'Cancelamento de trabalho', 'Olá {nome}. Informamos que {casting} foi cancelado pela produção/cliente. Não será necessário comparecer. Caso haja nova data ou substituição, entraremos em contato. Em caso de dúvidas, fale diretamente com a equipe May.'),
  ('geral', 'Agradecimento após o trabalho', 'Olá {nome}! Obrigado(a) pela participação em {casting}. A equipe May agradece seu profissionalismo e colaboração. Se houver novas informações sobre pagamento ou materiais, entraremos em contato por este canal.')
) as v(kind, title, body)
where not exists (
  select 1 from public.message_templates existing
  where existing.kind = v.kind and existing.title = v.title
);
