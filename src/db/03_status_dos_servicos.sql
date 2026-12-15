USE cabeleleila;

ALTER TABLE agendamento_servicos ADD COLUMN status ENUM('pendente', 'desistiu', 'concluido') NOT NULL DEFAULT 'pendente';

