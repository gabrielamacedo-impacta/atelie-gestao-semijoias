export class ErroEntrada extends Error {}

function exigir(condicao, mensagem) {
  if (!condicao) throw new ErroEntrada(mensagem);
}

export class Produto {
  constructor({nome, categoria, preco}) {
    exigir(typeof nome === 'string' && nome.trim().length >= 2 && nome.length <= 60, 'Informe um nome de 2 a 60 caracteres.');
    exigir(['Anel','Brinco','Colar','Pulseira'].includes(categoria), 'Categoria inválida.');
    exigir(Number.isInteger(preco) && preco > 0 && preco <= 10000000, 'Preço inválido. Use até R$ 100.000,00.');
    this.nome = nome.trim();
    this.categoria = categoria;
    this.preco = preco;
  }
}

export class Movimento {
  constructor({produtoId, tipo, quantidade}, produto) {
    exigir(produto, 'Peça não encontrada.');
    exigir(['entrada','venda'].includes(tipo), 'Operação inválida.');
    exigir(Number.isInteger(quantidade) && quantidade > 0 && quantidade <= 10000, 'Informe de 1 a 10.000 unidades inteiras.');
    exigir(tipo !== 'venda' || quantidade <= produto.saldo, 'Estoque insuficiente para esta venda.');
    this.produtoId = produtoId;
    this.tipo = tipo;
    this.quantidade = quantidade;
    this.valor = tipo === 'venda' ? produto.preco * quantidade : 0;
  }

  variacao() {
    return this.tipo === 'entrada' ? this.quantidade : -this.quantidade;
  }
}

export class Estoque {
  constructor(db) {
    this.db = db;
  }

  cadastrar(dados) {
    const p = new Produto(dados);
    const resultado = this.db.prepare('INSERT INTO produto(nome,categoria,preco) VALUES(?,?,?) ON CONFLICT(nome) DO NOTHING')
      .run(p.nome, p.categoria, p.preco);
    exigir(resultado.changes, 'Essa peça já está cadastrada.');
  }

  movimentar(dados) {
    exigir(Number.isSafeInteger(dados.produtoId), 'Selecione uma peça.');
    // Saldo e histórico devem mudar juntos, mesmo em caso de erro.
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const produto = this.db.prepare('SELECT * FROM produto WHERE id=?').get(dados.produtoId);
      const m = new Movimento(dados, produto);
      this.db.prepare('UPDATE produto SET saldo=saldo+? WHERE id=?').run(m.variacao(), m.produtoId);
      this.db.prepare('INSERT INTO movimento(produtoId,tipo,quantidade,valor) VALUES(?,?,?,?)')
        .run(m.produtoId, m.tipo, m.quantidade, m.valor);
      this.db.exec('COMMIT');
    } catch (erro) {
      this.db.exec('ROLLBACK');
      throw erro;
    }
  }

  consultar() {
    return {
      produtos: this.db.prepare('SELECT * FROM produto ORDER BY id DESC').all(),
      movimentos: this.db.prepare('SELECT m.*, p.nome FROM movimento m JOIN produto p ON p.id=m.produtoId ORDER BY m.id DESC').all()
    };
  }
}
