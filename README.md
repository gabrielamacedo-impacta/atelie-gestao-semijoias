# Ateliê

Controle local de estoque e vendas de semijoias. A responsável pela loja consegue verificar quais peças precisam de reposição e quanto faturou por modelo. Cada venda contém um modelo e pode incluir várias unidades.

**Participante** — Gabriela Andrea de Macedo  
**Turma** — ADS 5A • 2026/2 • Projeto de Software

[Quadro de funcionalidades](BOARD.md) · [Diagrama de classes](docs/classes.svg) · [Casos de uso](docs/casos-de-uso.svg)

## Executar no Mac

1. Extraia a pasta Atelie em Documentos. Abra o VS Code em uma nova janela e selecione Atelie.code-workspace em Arquivo → Abrir Workspace do Arquivo. Também é possível abrir a pasta Atelie diretamente.
2. Abra um terminal nessa janela. Confira com `pwd` se a pasta atual termina em `/Atelie`. Confira com `node -v` se o Node.js é 24 ou superior. O projeto foi testado no Node.js 24.24.0 e usa o SQLite integrado. Nenhum pacote externo é necessário.
3. Execute `npm start` e abra [o sistema local](http://127.0.0.1:4317). O banco começa vazio. Para encerrar, pressione Control + C no terminal.
4. Execute `npm test` para rodar cinco testes com bancos isolados. Se a porta estiver em uso, execute `PORT=4318 npm start` e abra http://127.0.0.1:4318.

## Exemplo para reproduzir

Cadastre o Colar Luar por R$ 79,90, registre uma entrada de cinco unidades e venda três. O saldo passa a duas unidades e o faturamento chega a R$ 239,70. Uma nova tentativa de venda de três deve ser recusada. Consulte o histórico e aplique o filtro Colar no relatório. Para comparar categorias, cadastre também o Anel Sol a R$ 49,90, registre quatro unidades e venda uma. O total geral será de R$ 289,60.

## Três camadas

| Camada | Arquivos | Responsabilidade |
| --- | --- | --- |
| Interface | web/ | HTML, CSS e JavaScript. Envia formulários e calcula os indicadores a partir dos registros retornados. |
| Aplicação | servidor.js e estoque.js | API HTTP, validações e regras de saldo. |
| Dados | banco.js | Cria o arquivo atelie.sqlite e as tabelas produto e movimento. Cada movimento aponta para uma peça. |

O banco atribui os identificadores, a data em UTC e o saldo inicial. A interface mostra o horário local. Preços e receitas são inteiros em centavos. O valor de cada venda é armazenado no momento da operação. A entrada tem receita zero. O saldo e o histórico são atualizados na mesma transação.

## API local

| Método e caminho | Corpo JSON | Resultado |
| --- | --- | --- |
| GET /api/estoque | Sem corpo | 200 com produtos e movimentos |
| POST /api/produtos | `{"nome":"Colar Luar","categoria":"Colar","preco":7990}` | 201 com estoque atualizado |
| POST /api/movimentos | `{"produtoId":1,"tipo":"entrada","quantidade":5}` | 201 com saldo atualizado |
| POST /api/movimentos | `{"produtoId":1,"tipo":"venda","quantidade":3}` | 201 ou 422 se faltar saldo |

Os envios usam Content-Type application/json. O identificador 1 representa a primeira peça de um banco novo. Uma violação de regra retorna 422 com a mensagem no campo erro.

## Limites

Protótipo acadêmico local, de uso individual, sem autenticação ou sincronização com lojas. O relatório cobre todo o período e mostra receita bruta. O alerta indica saldo de até duas unidades. O arquivo do banco fica fora do controle de versão.
