USE cabeleleila;

CREATE TABLE IF NOT EXISTS agendamentos (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  data_hora  DATETIME NOT NULL,
  status     ENUM('pendente', 'confirmado', 'cancelado', 'concluido') NOT NULL DEFAULT 'pendente',
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS servicos (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL UNIQUE,
  preco       DECIMAL(6,2) NOT NULL,
  duracao_min INT NOT NULL
);

CREATE TABLE IF NOT EXISTS agendamento_servicos (
  agendamento_id INT NOT NULL,
  servico_id     INT NOT NULL,
  preco          DECIMAL(6,2) NOT NULL,
  PRIMARY KEY (agendamento_id, servico_id),
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id),
  FOREIGN KEY (servico_id) REFERENCES servicos(id)
);

INSERT IGNORE INTO servicos (nome, preco, duracao_min) VALUES
  ('Corte', 50.00, 60),
  ('Escova', 40.00, 20),
  ('Manicure', 30.00, 45);