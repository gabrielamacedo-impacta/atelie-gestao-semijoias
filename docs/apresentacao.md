# Guia para explicar o projeto

## Que problema ele resolve?

Uma loja pequena precisa saber quais peças estão acabando e quanto vendeu. A contagem manual pode divergir das vendas. O Ateliê registra a operação e atualiza o saldo de uma vez.

## Como acompanhar uma venda no código?

1. Em web/app.js, o formulário lê a peça e a quantidade e envia um POST para /api/movimentos.
2. Em servidor.js, a API lê o JSON e chama Estoque.movimentar.
3. Em estoque.js, a aplicação abre uma transação e consulta o saldo. Movimento valida a quantidade, calcula o valor e informa a variação negativa.
4. O SQLite salva o novo saldo e insere a linha do histórico. Se alguma etapa falhar, o rollback desfaz as alterações.
5. A interface recebe a consulta atualizada, recalcula os totais e exibe o alerta quando restam até duas unidades.

## Como ler os diagramas?

No diagrama de casos de uso, a figura à esquerda representa quem usa o software. Cada elipse mostra um objetivo dessa pessoa. A caixa delimita o sistema.

No diagrama de classes, cada retângulo apresenta nome, atributos e operações. A ligação 1 para 0..* indica que uma peça recém-cadastrada pode ainda não ter movimentos. Cada movimento se refere a uma peça. As setas tracejadas indicam que Estoque cria objetos das duas classes.

## Perguntas para praticar

- Por que usar centavos? Para somar valores inteiros. Três peças de 7.990 centavos geram 23.970 centavos.
- Por que separar produto e movimento? O saldo responde quanto há agora. O histórico permite acompanhar cada alteração.
- Por que validar na API? Qualquer cliente que envie dados à API precisa seguir a mesma regra, inclusive se não usar o formulário.
- Faturamento é lucro? O faturamento soma vendas brutas. Para calcular lucro seria preciso registrar e descontar custos e despesas.
- O que ainda falta para usar em uma loja real? Autenticação, permissões, backups e rotinas de estorno são exemplos de próximos passos.
