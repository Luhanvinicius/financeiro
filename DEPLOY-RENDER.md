# 🚀 Deploy no Render.com (Recomendado)

## Por que Render?
- ✅ **100% Gratuito** por tempo ilimitado
- ✅ PostgreSQL gratuito incluído
- ✅ Mais fácil de configurar
- ✅ Seu código atual funciona sem mudanças

## Passo a Passo:

### 1. Criar conta em https://render.com
- Entre com GitHub (mais fácil)

### 2. Criar banco PostgreSQL
1. Clique em "New +" > "PostgreSQL"
2. Nome: `financeiro-db`
3. Plano: **Free**
4. Clique "Create Database"
5. Aguarde terminar (cerca de 2 minutos)
6. Vá em "Info" e copie a "Internal Database URL"

### 3. Configurar variáveis de ambiente
No dashboard do PostgreSQL:
- Vá em "Connect" > "Internal Database URL"
- Copie a URL completa

### 4. Criar aplicação Web
1. Clique em "New +" > "Web Service"
2. Conecte seu repositório GitHub
3. Configure:
   - **Name:** `sistema-financeiro`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

### 5. Adicionar Environment Variables
Na seção "Environment Variables", adicione:
- `DATABASE_URL` = (a URL do PostgreSQL que copiou)
- `NODE_ENV` = `production`

### 6. Deploy!
Clique em "Create Web Service" e aguarde!

## Pronto! 🎉
Seu sistema estará rodando em:
`https://sistema-financeiro.onrender.com`

## Credenciais:
- Usuário: `admin`
- Senha: `admin`

