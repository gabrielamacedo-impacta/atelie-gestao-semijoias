const $ = seletor => document.querySelector(seletor);
const moeda = centavos => (centavos/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const abas = [...document.querySelectorAll('nav button')];
const categorias = ['Anel','Brinco','Colar','Pulseira'];
const busca = $('#busca'), filtro = $('#filtro'), modal = $('dialog');
let dados = {produtos:[], movimentos:[]}, aba = 0, operacao;

async function api(url, corpo) {
  const resposta = await fetch('/api/' + url, corpo ? {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(corpo)
  } : {});
  const json = await resposta.json();
  if (!resposta.ok) throw Error(json.erro);
  return json;
}

function linha(destino, itens, classe) {
  const tr = $(destino).insertRow();
  for (const valor of itens) {
    const celula = document.createElement(destino === 'thead' ? 'th' : 'td');
    tr.append(celula);
    if (classe && celula.cellIndex === itens.length-1) {
      const selo = document.createElement('span');
      selo.className = classe;
      selo.textContent = valor;
      celula.append(selo);
    } else celula.textContent = valor;
  }
}

function renderizar() {
  const inclui = p => p.nome.toLowerCase().includes(busca.value.trim().toLowerCase());
  const pecas = dados.produtos.filter(p => inclui(p) && (!filtro.value || aba === 1 || p.categoria === filtro.value));
  const historico = dados.movimentos.filter(m => inclui(m) && (!filtro.value || m.tipo === filtro.value));
  const ids = new Set(pecas.map(p => p.id));
  const vendas = dados.movimentos.filter(m => m.tipo === 'venda' && ids.has(m.produtoId));
  const soma = (lista, campo) => lista.reduce((total,item) => total+item[campo],0);
  const indicadores = [
    [['Unidades disponíveis',soma(pecas,'saldo')],['Modelos',pecas.length],['Até 2 unidades',pecas.filter(p=>p.saldo<=2).length]],
    [['Movimentações',historico.length],['Entradas em unidades',soma(historico.filter(m=>m.tipo==='entrada'),'quantidade')],['Unidades vendidas',soma(historico.filter(m=>m.tipo==='venda'),'quantidade')]],
    [['Faturamento',moeda(soma(vendas,'valor'))],['Unidades vendidas',soma(vendas,'quantidade')],['Vendas',vendas.length]]
  ];
  $('#resumo').innerHTML = indicadores[aba].map(([nome,valor])=> '<div>'+nome+'<b>'+valor+'</b></div>').join('');
  $('thead').replaceChildren();
  $('tbody').replaceChildren();
  linha('thead', [
    ['Peça','Categoria','Preço unitário','Quantidade','Situação'],
    ['Peça','Data e hora','Operação','Unidades','Receita'],
    ['Peça','Categoria','Vendidas','Faturamento']
  ][aba]);
  if (aba === 0) for (const p of pecas) {
    linha('tbody',[p.nome,p.categoria,moeda(p.preco),p.saldo,p.saldo>2?'Disponível':p.saldo?'Estoque baixo':'Esgotado'],p.saldo>2?'ok':'baixo');
  }
  if (aba === 1) for (const m of historico) {
    const data = new Date(m.data.replace(' ','T')+'Z').toLocaleString('pt-BR');
    linha('tbody',[m.nome,data,m.tipo==='venda'?'Venda':'Entrada',m.quantidade,m.tipo==='venda'?moeda(m.valor):'—']);
  }
  if (aba === 2) for (const p of pecas) {
    const itens = vendas.filter(m=>m.produtoId===p.id);
    linha('tbody',[p.nome,p.categoria,soma(itens,'quantidade'),moeda(soma(itens,'valor'))]);
  }
  $('#aviso').textContent = $('tbody').rows.length ? ['O alerta aparece com duas unidades ou menos.','Movimentações mais recentes primeiro.','Valores brutos de todo o período. Os filtros também atualizam os totais.'][aba] : 'Nenhum registro encontrado.';
}

function selecionar(i) {
  aba = i;
  abas.forEach((botao,j)=>botao.classList.toggle('ativo',i===j));
  $('h1').textContent = abas[i].textContent;
  $('article h2').textContent = ['Catálogo','Movimentações','Vendas por peça'][i];
  busca.value = '';
  filtro.replaceChildren(new Option(i===1?'Todas as operações':'Todas as categorias',''));
  if (i===1) filtro.append(new Option('Entrada','entrada'),new Option('Venda','venda'));
  else categorias.forEach(c=>filtro.add(new Option(c,c)));
  renderizar();
}

function abrir(tipo) {
  operacao = tipo;
  $('form p').textContent = '';
  $('form h2').textContent = {nova:'Nova peça',entrada:'Entrada de estoque',venda:'Registrar venda'}[tipo];
  if (tipo === 'nova') {
    $('#campos').innerHTML = '<label>Nome da peça<input name="nome" required minlength="2" maxlength="60"></label><label>Categoria<select name="categoria"></select></label><label>Preço em reais<input name="preco" inputmode="decimal" required pattern="[0-9]+([,.][0-9]{1,2})?" placeholder="0,00"></label>';
    categorias.forEach(c=>$('form select').add(new Option(c,c)));
  } else {
    if (!dados.produtos.length) {
      $('#aviso').textContent = 'Cadastre uma peça antes de movimentar o estoque.';
      return;
    }
    $('#campos').innerHTML = '<label>Peça<select name="produtoId"></select></label><label>Quantidade<input name="quantidade" type="number" min="1" max="10000" required></label>';
    dados.produtos.forEach(p=>$('form select').add(new Option(p.nome+' • saldo '+p.saldo,p.id)));
  }
  modal.showModal();
}

$('form').onsubmit = async evento => {
  evento.preventDefault();
  const campos = Object.fromEntries(new FormData(evento.target));
  const nova = operacao === 'nova';
  const corpo = nova ? {...campos,preco:Math.round(Number(campos.preco.replace(',','.'))*100)}
    : {tipo:operacao,produtoId:Number(campos.produtoId),quantidade:Number(campos.quantidade)};
  $('form .principal').disabled = true;
  try {
    dados = await api(nova?'produtos':'movimentos',corpo);
    modal.close();
    selecionar(aba);
    $('#aviso').textContent = {nova:'Peça cadastrada.',entrada:'Entrada registrada.',venda:'Venda registrada.'}[operacao];
  } catch (erro) {
    $('form p').textContent = erro.message;
  } finally {
    $('form .principal').disabled = false;
  }
};
abas.forEach((botao,i)=>botao.onclick=()=>selecionar(i));
for (const tipo of ['nova','entrada','venda']) $('#'+tipo).onclick=()=>abrir(tipo);
$('#fechar').onclick=()=>modal.close();
busca.oninput = filtro.onchange = renderizar;
try {
  dados = await api('estoque');
  selecionar(0);
} catch {
  $('#aviso').textContent = 'Erro ao carregar o estoque. Verifique o servidor e recarregue a página.';
}
