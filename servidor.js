import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { abrirBanco } from './banco.js';
import { Estoque, ErroEntrada } from './estoque.js';

const porta = Number(process.env.PORT || 4317);
const estoque = new Estoque(abrirBanco(new URL('./atelie.sqlite', import.meta.url)));
const arquivos = new Map([
  ['/', ['index.html','text/html']],
  ['/app.js', ['app.js','text/javascript']],
  ['/estilo.css', ['estilo.css','text/css']]
]);

createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const responder = (status, objeto) => {
    res.writeHead(status);
    res.end(JSON.stringify(objeto));
  };
  try {
    if (!['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0]))
      return responder(403, {erro:'Endereço inválido.'});
    if (req.method === 'GET' && arquivos.has(req.url)) {
      const [nome, tipo] = arquivos.get(req.url);
      res.setHeader('Content-Type', tipo + '; charset=utf-8');
      return res.end(readFileSync(new URL('./web/' + nome, import.meta.url)));
    }
    if (req.method === 'GET' && req.url === '/api/estoque') return responder(200, estoque.consultar());
    if (req.method !== 'POST' || !['/api/produtos','/api/movimentos'].includes(req.url))
      return responder(404, {erro:'Rota inexistente.'});
    if (req.headers['content-type']?.split(';')[0] !== 'application/json')
      return responder(415, {erro:'Envie JSON.'});
    let corpo = '';
    req.setEncoding('utf8');
    for await (const parte of req) {
      corpo += parte;
      if (corpo.length > 4096) return responder(413, {erro:'Pedido muito grande.'});
    }
    const dados = JSON.parse(corpo);
    if (!dados || typeof dados !== 'object') throw new ErroEntrada('Dados inválidos.');
    if (req.url === '/api/produtos') estoque.cadastrar(dados);
    else estoque.movimentar(dados);
    responder(201, estoque.consultar());
  } catch (e) {
    if (e instanceof SyntaxError) return responder(400, {erro:'JSON inválido.'});
    if (e instanceof ErroEntrada) return responder(422, {erro:e.message});
    console.error(e);
    responder(500, {erro:'Falha interna.'});
  }
}).listen(porta,'127.0.0.1', () => console.log('Abra http://127.0.0.1:' + porta));
