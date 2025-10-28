# 💰 Sistema Financeiro para Freelancers

Sistema completo de gestão financeira desenvolvido em Node.js para freelancers acompanharem seus ganhos e despesas.

## 🎯 Funcionalidades

- ✅ **Login e Registro** - Sistema de autenticação seguro
- ✅ **Dashboard** - Visão geral das finanças com cards informativos
- ✅ **Gestão de Receitas** - Cadastro e acompanhamento de ganhos
- ✅ **Gestão de Despesas** - Controle completo de gastos
- ✅ **Categorias** - Organize receitas e despesas por categorias
- ✅ **Saldo Atual vs Previsto** - Veja seu saldo atual e projeções futuras
- ✅ **A Receber e A Pagar** - Acompanhe valores pendentes
- ✅ **Gráficos** - Visualize despesas por categoria
- ✅ **Interface Moderna** - Design responsivo e bonito

## 🚀 Como Instalar e Usar

### Pré-requisitos

- Node.js 14 ou superior
- NPM (geralmente vem com o Node.js)

### Instalação

1. **Clone ou baixe este projeto**

2. **Abra o terminal nesta pasta e instale as dependências:**
```bash
npm install
```

3. **Inicie o servidor:**
```bash
npm start
```

Ou para desenvolvimento com auto-reload:
```bash
npm run dev
```

4. **Acesse no navegador:**
```
http://localhost:3000
```

### Credenciais Padrão

- **Usuário:** `admin`
- **Senha:** `admin`

## 📁 Estrutura do Projeto

```
Financeiro/
├── server.js          # Servidor principal (Express)
├── package.json       # Dependências do projeto
├── financeiro.db      # Banco de dados SQLite (criado automaticamente)
├── views/             # Templates EJS
│   ├── login.ejs
│   ├── register.ejs
│   ├── dashboard.ejs
│   ├── transacoes.ejs
│   └── categorias.ejs
└── README.md
```

## 🎨 Tecnologias Utilizadas

- **Backend:** Node.js + Express
- **Banco de Dados:** SQLite
- **Autenticação:** bcrypt + sessions
- **Frontend:** EJS (Embedded JavaScript) + HTML/CSS/JavaScript puro
- **Design:** CSS moderno com gradientes e animações

## 📊 Funcionalidades Detalhadas

### Dashboard
- Total de receitas recebidas
- Total de despesas pagas
- Saldo atual
- Valores a receber
- Valores a pagar
- Previsão de saldo
- Últimas transações
- Gráfico de despesas por categoria

### Transações
- Adicionar receitas e despesas
- Marcar como pago/recebido
- Filtrar por tipo (todas, receitas ou despesas)
- Excluir transações
- Associar a categorias

### Categorias
- Criar categorias personalizadas
- Definir cor para cada categoria
- Separar por tipo (receita/despesa)
- Excluir categorias

## 💡 Dicas de Uso

1. **Cadastre categorias primeiro** - Organize suas receitas e despesas criando categorias
2. **Use cores diferentes** - Facilite a visualização usando cores distintas para cada categoria
3. **Mantenha em dia** - Registre suas transações assim que ocorrerem
4. **Acompanhe o saldo previsto** - Veja projeções futuras considerando valores pendentes

## 🔒 Segurança

- Senhas são criptografadas com bcrypt
- Sessões seguras implementadas
- Proteção contra SQL injection usando prepared statements

## 📝 Licença

MIT - Sinta-se livre para usar e modificar!

## 🆘 Suporte

Em caso de dúvidas ou problemas, verifique:
1. Se o Node.js está instalado corretamente
2. Se todas as dependências foram instaladas (`npm install`)
3. Se a porta 3000 está disponível

---

**Desenvolvido com ❤️ para freelancers!**

