import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {abrirBanco} from '../banco.js';
import {Estoque} from '../estoque.js';

const p = {nome:'Luar',categoria:'Colar',preco:7990};
const entrada = {produtoId:1,tipo:'entrada',quantidade:5};
const venda = {...entrada,tipo:'venda',quantidade:3};

function preparar(t) {
  const db = abrirBanco(':memory:');
  t.after(()=>db.close());
  const estoque = new Estoque(db);
  estoque.cadastrar(p);
  return estoque;
}

test('cadastro começa zerado e impede duplicidade', t=>{
  const e = preparar(t);
  assert.equal(e.consultar().produtos[0].saldo,0);
  assert.throws(()=>e.cadastrar(p),/já está/);
});

test('preços, quantidades e peças inválidas', t=>{
  const e = preparar(t);
  assert.throws(()=>e.cadastrar({...p,preco:-1}),/Preço/);
  for (const quantidade of [0,-1,1.5]) assert.throws(()=>e.movimentar({...entrada,quantidade}),/inteiras/);
  assert.throws(()=>e.movimentar({...entrada,produtoId:99}),/encontrada/);
});

test('venda calcula em centavos e desconta unidades', t=>{
  const e = preparar(t);
  e.movimentar(entrada);
  e.movimentar(venda);
  const {produtos,movimentos} = e.consultar();
  assert.equal(produtos[0].saldo,2);
  assert.equal(movimentos[0].valor,23970);
  assert.equal(movimentos[1].valor,0);
});

test('venda acima do saldo preserva o histórico e o estoque', t=>{
  const e = preparar(t);
  e.movimentar(entrada);
  e.movimentar(venda);
  const antes = e.consultar();
  assert.throws(()=>e.movimentar(venda),/insuficiente/);
  assert.deepEqual(e.consultar(),antes);
});

test('persistência após reabrir o banco', t=>{
  const dir = mkdtempSync(join(tmpdir(),'atelie-'));
  t.after(()=>rmSync(dir,{recursive:true}));
  const arquivo = join(dir,'teste.sqlite');
  const e = new Estoque(abrirBanco(arquivo));
  e.cadastrar(p);
  e.movimentar(entrada);
  e.db.close();
  const novo = new Estoque(abrirBanco(arquivo));
  assert.equal(novo.consultar().produtos[0].saldo,5);
  assert.equal(novo.consultar().movimentos.length,1);
  novo.db.close();
});
