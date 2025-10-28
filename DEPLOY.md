# 🚀 Como fazer Deploy no Vercel

## MongoDB já configurado ✅
Você já tem o MongoDB criado no Vercel com a seguinte conexão:
```
MONGODB_URI=mongodb+srv://Vercel-Admin-financeiro:miv8jP7RAI7XHJWW@financeiro.p3wbalx.mongodb.net/?retryWrites=true&w=majority
```

## Passo a Passo:

### 1. Instalar Vercel CLI
```bash
npm install -g vercel
```

### 2. Fazer Login no Vercel
```bash
vercel login
```

### 3. Deploy no Vercel
```bash
vercel
```

Siga as instruções:
- Link ao projeto? Y
- Escolha o projeto "financeiro"
- Deixe os outros campos como padrão

### 4. Adicionar Variável de Ambiente
No dashboard do Vercel:
1. Vá em Settings > Environment Variables
2. Adicione:
   - Nome: `MONGODB_URI`
   - Valor: `mongodb+srv://Vercel-Admin-financeiro:miv8jP7RAI7XHJWW@financeiro.p3wbalx.mongodb.net/?retryWrites=true&w=majority`
   - Apply to: Production, Preview, Development

### 5. Aguardar o Deploy

## ⚠️ IMPORTANTE

O sistema atual está usando SQLite. Para funcionar no Vercel com MongoDB, você precisa:

**Opção 1: Usar o Render.com (mais fácil)**
- Mantém o código SQLite
- Deploy direto
- PostgreSQL gratuito incluído

**Opção 2: Adaptar para MongoDB**
- Preciso reescrever todo o código do banco
- Mais trabalho, mas funciona no Vercel

Qual você prefere?

