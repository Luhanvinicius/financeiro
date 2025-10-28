# 🚀 Deploy no Render.com - GUIA COMPLETO

## ✅ PostgreSQL já criado!
Você já tem:
- **Banco:** financeiro
- **URL Interna:** postgresql://financeiro:VLbpi76CW8od6JocZUjpQXmipX7mFj7f@dpg-d40j1i7gi27c73fk43ig-a/financeiro_ub7t

## 📋 Passos para Deploy:

### 1. Subir código no GitHub
```bash
git init
git add .
git commit -m "Sistema financeiro pronto"
git remote add origin https://github.com/SEU_USUARIO/seu-repositorio.git
git push -u origin main
```

### 2. No Render.com
1. Acesse: https://dashboard.render.com
2. Clique em **"New +"** > **"Web Service"**
3. Conecte seu repositório GitHub
4. Configure:
   - **Name:** `sistema-financeiro`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

### 3. Adicionar Environment Variables
Em **"Environment"**, adicione:
- **Name:** `DATABASE_URL`
- **Value:** `postgresql://financeiro:VLbpi76CW8od6JocZUjpQXmipX7mFj7f@dpg-d40j1i7gi27c73fk43ig-a/financeiro_ub7t`

### 4. Deploy!
Clique em **"Create Web Service"**

## ⚠️ IMPORTANTE
Adaptei o código para PostgreSQL! Agora você precisa:
1. Seguir os passos acima
2. Fazer push do código atualizado
3. Fazer o deploy

## 🎉 Sua URL será:
`https://sistema-financeiro.onrender.com`

---

**Próximo passo:** Faça o push do código para o GitHub e siga os passos acima!

