import { DatabaseSync } from 'node:sqlite';

export function abrirBanco(arquivo) {
  const db = new DatabaseSync(arquivo);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS produto (
      id INTEGER PRIMARY KEY,
      nome TEXT UNIQUE COLLATE NOCASE NOT NULL,
      categoria TEXT NOT NULL,
      preco INTEGER NOT NULL CHECK(preco > 0),
      saldo INTEGER NOT NULL DEFAULT 0 CHECK(saldo >= 0)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS movimento (
      id INTEGER PRIMARY KEY,
      produtoId INTEGER NOT NULL REFERENCES produto(id),
      tipo TEXT NOT NULL CHECK(tipo IN ('entrada','venda')),
      quantidade INTEGER NOT NULL CHECK(quantidade > 0),
      valor INTEGER NOT NULL,
      data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) STRICT;
  `);
  return db;
}
