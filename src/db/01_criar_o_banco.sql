CREATE DATABASE IF NOT EXISTS cabeleleila;
USE cabeleleila;

CREATE TABLE IF NOT EXISTS usuarios (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nome       VARCHAR(150) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  telefone   VARCHAR(20)  NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  papel      ENUM('cliente', 'admin') NOT NULL DEFAULT 'cliente',
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);