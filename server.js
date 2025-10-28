const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://financeiro:VLbpi76CW8od6JocZUjpQXmipX7mFj7f@dpg-d40j1i7gi27c73fk43ig-a/financeiro_ub7t',
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
    secret: 'sua-chave-secreta-aqui-altere-em-producao',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Inicializar banco de dados PostgreSQL
async function initDB() {
    try {
        // Tabela de usuários
        await pool.query(`CREATE TABLE IF NOT EXISTS usuarios (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Tabela de categorias
        await pool.query(`CREATE TABLE IF NOT EXISTS categorias (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
            nome TEXT NOT NULL,
            tipo TEXT NOT NULL,
            cor TEXT,
            UNIQUE(usuario_id, nome, tipo)
        )`);
        
        // Tabela de transações
        await pool.query(`CREATE TABLE IF NOT EXISTS transacoes (
            id SERIAL PRIMARY KEY,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
            tipo TEXT NOT NULL,
            categoria_id INTEGER REFERENCES categorias(id),
            descricao TEXT NOT NULL,
            valor DECIMAL(10,2) NOT NULL,
            data DATE NOT NULL,
            pago INTEGER DEFAULT 0,
            data_vencimento DATE,
            observacoes TEXT,
            recorrente INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Criar usuário padrão se não existir
        const result = await pool.query('SELECT * FROM usuarios WHERE username = $1', ['admin']);
        
        if (result.rows.length === 0) {
            const hash = await bcrypt.hash('admin', 10);
            await pool.query('INSERT INTO usuarios (username, email, password) VALUES ($1, $2, $3)', 
                ['admin', 'admin@admin.com', hash]);
            console.log('Usuário admin criado!');
        }
        
        console.log('✅ Banco de dados inicializado!');
    } catch (err) {
        console.error('Erro ao inicializar banco:', err);
    }
}

// Middleware de autenticação
function requireAuth(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.redirect('/login');
    }
}

// Função helper para formatar moeda
function formatCurrency(value) {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
}

// ROTAS

// Login
app.get('/login', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const result = await pool.query('SELECT * FROM usuarios WHERE username = $1', [username]);
        const user = result.rows[0];
        
        if (user && await bcrypt.compare(password, user.password)) {
            req.session.userId = user.id.toString();
            req.session.username = user.username;
            res.redirect('/dashboard');
        } else {
            res.render('login', { error: 'Usuário ou senha incorretos!' });
        }
    } catch (err) {
        res.render('login', { error: 'Erro ao fazer login' });
    }
});

// Registro
app.get('/register', (req, res) => {
    if (req.session.userId) return res.redirect('/dashboard');
    res.render('register', { error: null });
});

app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    
    try {
        const existing = await pool.query('SELECT * FROM usuarios WHERE username = $1 OR email = $2', [username, email]);
        
        if (existing.rows.length > 0) {
            return res.render('register', { error: 'Usuário ou email já existe!' });
        }
        
        const hash = await bcrypt.hash(password, 10);
        await pool.query('INSERT INTO usuarios (username, email, password) VALUES ($1, $2, $3)', 
            [username, email, hash]);
        
        res.redirect('/login');
    } catch (err) {
        res.render('register', { error: 'Erro ao criar conta' });
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// Dashboard
app.get('/', requireAuth, (req, res) => {
    res.redirect('/dashboard');
});

app.get('/dashboard', requireAuth, async (req, res) => {
    const categoria = req.query.categoria || '';
    const mes = req.query.mes || '';
    const ano = req.query.ano || '';
    const status = req.query.status !== '' ? req.query.status : undefined;
    const userId = req.session.userId;
    
    try {
        // Receitas pagas
        const receitasResult = await pool.query(
            `SELECT SUM(valor) as total FROM transacoes 
             WHERE usuario_id = $1 AND tipo = 'receita' AND pago = 1`, 
            [userId]
        );
        const totalReceitas = parseFloat(receitasResult.rows[0]?.total) || 0;
        
        // Despesas pagas
        const despesasResult = await pool.query(
            `SELECT SUM(valor) as total FROM transacoes 
             WHERE usuario_id = $1 AND tipo = 'despesa' AND pago = 1`, 
            [userId]
        );
        const totalDespesas = parseFloat(despesasResult.rows[0]?.total) || 0;
        const saldo = totalReceitas - totalDespesas;
        
        // A receber
        const receberResult = await pool.query(
            `SELECT SUM(valor) as total FROM transacoes 
             WHERE usuario_id = $1 AND tipo = 'receita' AND pago = 0`, 
            [userId]
        );
        const totalReceber = parseFloat(receberResult.rows[0]?.total) || 0;
        
        // A pagar
        const pagarResult = await pool.query(
            `SELECT SUM(valor) as total FROM transacoes 
             WHERE usuario_id = $1 AND tipo = 'despesa' AND pago = 0`, 
            [userId]
        );
        const totalPagar = parseFloat(pagarResult.rows[0]?.total) || 0;
        const previsaoSaldo = saldo + totalReceber - totalPagar;
        
        // Busca categorias
        const categoriasResult = await pool.query(
            'SELECT * FROM categorias WHERE usuario_id = $1 ORDER BY nome', 
            [userId]
        );
        const categorias = categoriasResult.rows;
        
        // Transações com filtros
        let transacoesQuery = `
            SELECT t.*, c.nome as categoria_nome, c.cor 
            FROM transacoes t
            LEFT JOIN categorias c ON t.categoria_id = c.id
            WHERE t.usuario_id = $1
        `;
        const queryParams = [userId];
        let paramIndex = 2;
        
        if (categoria) {
            transacoesQuery += ` AND t.categoria_id = $${paramIndex}`;
            queryParams.push(categoria);
            paramIndex++;
        }
        
        if (mes) {
            transacoesQuery += ` AND EXTRACT(MONTH FROM t.data) = $${paramIndex}`;
            queryParams.push(parseInt(mes));
            paramIndex++;
        }
        
        if (ano) {
            transacoesQuery += ` AND EXTRACT(YEAR FROM t.data) = $${paramIndex}`;
            queryParams.push(parseInt(ano));
            paramIndex++;
        }
        
        if (status !== undefined) {
            transacoesQuery += ` AND t.pago = $${paramIndex}`;
            queryParams.push(parseInt(status));
        }
        
        transacoesQuery += ` ORDER BY t.data DESC, t.created_at DESC LIMIT 50`;
        
        const transacoesResult = await pool.query(transacoesQuery, queryParams);
        const transacoes = transacoesResult.rows;
        
        // Despesas por categoria
        const despesasCatResult = await pool.query(
            `SELECT c.nome, SUM(t.valor) as total, c.cor
             FROM transacoes t
             JOIN categorias c ON t.categoria_id = c.id
             WHERE t.usuario_id = $1 AND t.tipo = 'despesa' AND t.pago = 1
             GROUP BY c.id, c.nome, c.cor
             ORDER BY total DESC
             LIMIT 5`, 
            [userId]
        );
        const despesasCategoria = despesasCatResult.rows;
        
        res.render('dashboard', {
            username: req.session.username,
            totalReceitas,
            totalDespesas,
            saldo,
            totalReceber,
            totalPagar,
            previsaoSaldo,
            transacoes,
            despesasCategoria,
            categorias,
            filtros: { categoria, mes, ano, status },
            formatCurrency
        });
    } catch (err) {
        console.error('Erro no dashboard:', err);
        res.send('Erro ao carregar dashboard');
    }
});

// Transações
app.get('/transacoes', requireAuth, async (req, res) => {
    const userId = req.session.userId;
    const tipo = req.query.tipo || 'todos';
    
    try {
        const categoriasResult = await pool.query(
            'SELECT * FROM categorias WHERE usuario_id = $1 ORDER BY nome', 
            [userId]
        );
        const categorias = categoriasResult.rows;
        
        let query = `
            SELECT t.*, c.nome as categoria_nome, c.cor 
            FROM transacoes t
            LEFT JOIN categorias c ON t.categoria_id = c.id
            WHERE t.usuario_id = $1
        `;
        const params = [userId];
        
        if (tipo !== 'todos') {
            query += ` AND t.tipo = $2`;
            params.push(tipo);
        }
        
        query += ` ORDER BY t.data DESC, t.created_at DESC`;
        
        const transacoesResult = await pool.query(query, params);
        const transacoes = transacoesResult.rows;
        
        res.render('transacoes', {
            username: req.session.username,
            transacoes,
            categorias,
            tipoSelecionado: tipo,
            formatCurrency
        });
    } catch (err) {
        console.error('Erro:', err);
        res.send('Erro ao carregar transações');
    }
});

// Nova transação
app.post('/api/transacao', requireAuth, async (req, res) => {
    const { tipo, categoria_id, descricao, valor, data, pago, data_vencimento, observacoes, recorrente } = req.body;
    
    try {
        const pagoValue = (pago === 1 || pago === '1' || pago === true) ? 1 : 0;
        const recorrenteValue = (recorrente === 1 || recorrente === '1' || recorrente === true) ? 1 : 0;
        
        await pool.query(
            `INSERT INTO transacoes (usuario_id, tipo, categoria_id, descricao, valor, data, pago, data_vencimento, observacoes, recorrente)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [req.session.userId, tipo, categoria_id || null, descricao, valor, data, pagoValue, 
             data_vencimento || null, observacoes || null, recorrenteValue]
        );
        
        res.json({ success: true });
    } catch (err) {
        console.error('Erro:', err);
        res.json({ success: false, error: err.message });
    }
});

// Marcar transação como paga
app.post('/api/transacao/:id/pagar', requireAuth, async (req, res) => {
    try {
        await pool.query(
            'UPDATE transacoes SET pago = 1 WHERE id = $1 AND usuario_id = $2',
            [req.params.id, req.session.userId]
        );
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

// Excluir transação
app.delete('/api/transacao/:id', requireAuth, async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM transacoes WHERE id = $1 AND usuario_id = $2',
            [req.params.id, req.session.userId]
        );
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

// Categorias
app.get('/categorias', requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM categorias WHERE usuario_id = $1 ORDER BY tipo, nome', 
            [req.session.userId]
        );
        const categorias = result.rows;
        
        res.render('categorias', {
            username: req.session.username,
            categorias
        });
    } catch (err) {
        console.error('Erro:', err);
        res.send('Erro ao carregar categorias');
    }
});

// Nova categoria
app.post('/api/categoria', requireAuth, async (req, res) => {
    const { nome, tipo, cor } = req.body;
    
    try {
        await pool.query(
            'INSERT INTO categorias (usuario_id, nome, tipo, cor) VALUES ($1, $2, $3, $4)',
            [req.session.userId, nome, tipo, cor]
        );
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

// Excluir categoria
app.delete('/api/categoria/:id', requireAuth, async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM categorias WHERE id = $1 AND usuario_id = $2',
            [req.params.id, req.session.userId]
        );
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

// Inicializar e iniciar servidor
initDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
        console.log(`📊 Sistema Financeiro iniciado com sucesso!`);
    });
}).catch(err => {
    console.error('Erro ao inicializar:', err);
});
