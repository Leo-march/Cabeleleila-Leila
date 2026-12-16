USE cabeleleila;

UPDATE agendamentos a
JOIN (
  SELECT
    agendamento_id,
    SUM(CASE WHEN status = 'pendente' THEN 1 ELSE 0 END) AS servicos_pendentes,
    SUM(CASE WHEN status = 'concluido' THEN 1 ELSE 0 END) AS servicos_concluidos
  FROM agendamento_servicos
  GROUP BY agendamento_id
) AS resumo ON resumo.agendamento_id = a.id
SET a.status = 'concluido'
WHERE resumo.servicos_pendentes = 0
  AND resumo.servicos_concluidos > 0
  AND a.status IN ('pendente', 'confirmado');
