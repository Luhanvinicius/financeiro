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
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 horas
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Inicializar banco de dados
function initDB() {
    const db = new sqlite3.Database(DATABASE);
    
    db.serialize(() => {
        // Tabela de usuários
        db.run(`CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Tabela de categorias
        db.run(`CREATE TABLE IF NOT EXISTS categorias (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL,
            nome TEXT NOT NULL,
            tipo TEXT NOT NULL,
            cor TEXT,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        )`);
        
        // Tabela de transações
        db.run(`CREATE TABLE IF NOT EXISTS transacoes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL,
            tipo TEXT NOT NULL,
            categoria_id INTEGER,
            descricao TEXT NOT NULL,
            valor REAL NOT NULL,
            data DATE NOT NULL,
            pago INTEGER DEFAULT 0,
            data_vencimento DATE,
            observacoes TEXT,
            recorrente INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
            FOREIGN KEY (categoria_id) REFERENCES categorias(id)
        )`);
        
        // Adicionar coluna recorrente se não existir (para bancos antigos)
        db.run(`ALTER TABLE transacoes ADD COLUMN recorrente INTEGER DEFAULT 0`, (err) => {
            // Ignorar erro se coluna já existe
        });
        
        // Criar usuário padrão
        db.get('SELECT * FROM usuarios WHERE username = ?', ['admin'], (err, row) => {
            if (!row) {
                bcrypt.hash('admin', 10, (err, hash) => {
                    if (err) {
                        console.error('Erro ao criar hash:', err);
                        db.close();
                        return;
                    }
                    db.run('INSERT INTO usuarios (username, email, password) VALUES (?, ?, ?)', 
                        ['admin', 'admin@admin.com', hash], function(err) {
                            if (err) {
                                console.error('Erro ao inserir usuário admin:', err);
                            }
                            db.close();
                        });
                });
            } else {
                db.close();
            }
        });
    });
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
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

// ROTAS

// Login
app.get('/login', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('login', { error: null });
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const db = new sqlite3.Database(DATABASE);
    
    db.get('SELECT * FROM usuarios WHERE username = ?', [username], (err, user) => {
        if (err) {
            db.close();
            return res.render('login', { error: 'Erro ao fazer login' });
        }
        
        if (user && bcrypt.compareSync(password, user.password)) {
            req.session.userId = user.id;
            req.session.username = user.username;
            db.close();
            res.redirect('/dashboard');
        } else {
            db.close();
            res.render('login', { error: 'Usuário ou senha incorretos!' });
        }
    });
});

// Registro
app.get('/register', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('register', { error: null });
});

app.post('/register', (req, res) => {
    const { username, email, password } = req.body;
    const db = new sqlite3.Database(DATABASE);
    
    // Verificar se usuário já existe
    db.get('SELECT * FROM usuarios WHERE username = ? OR email = ?', [username, email], (err, existingUser) => {
        if (existingUser) {
            db.close();
            return res.render('register', { error: 'Usuário ou email já existe!' });
        }
        
        bcrypt.hash(password, 10, (err, hash) => {
            db.run('INSERT INTO usuarios (username, email, password) VALUES (?, ?, ?)', 
                [username, email, hash], (err) => {
                    db.close();
                    if (err) {
                        return res.render('register', { error: 'Erro ao criar conta' });
                    }
                    res.redirect('/login');
                });
        });
    });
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

app.get('/dashboard', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    const userId = req.session.userId;
    
    // Pegar filtros
    const categoria = req.query.categoria || '';
    const mes = req.query.mes || '';
    const ano = req.query.ano || '';
    const status = req.query.status || '';
    
    // Receitas pagas
    db.get(`SELECT SUM(valor) as total FROM transacoes 
            WHERE usuario_id = ? AND tipo = 'receita' AND pago = 1`, 
        [userId], (err, row) => {
            const totalReceitas = row.total || 0;
            
            // Despesas pagas
            db.get(`SELECT SUM(valor) as total FROM transacoes 
                    WHERE usuario_id = ? AND tipo = 'despesa' AND pago = 1`, 
                [userId], (err, row) => {
                    const totalDespesas = row.total || 0;
                    const saldo = totalReceitas - totalDespesas;
                    
                    // A receber
                    db.get(`SELECT SUM(valor) as total FROM transacoes 
                            WHERE usuario_id = ? AND tipo = 'receita' AND pago = 0`, 
                        [userId], (err, row) => {
                            const totalReceber = row.total || 0;
                            
                            // A pagar
                            db.get(`SELECT SUM(valor) as total FROM transacoes 
                                    WHERE usuario_id = ? AND tipo = 'despesa' AND pago = 0`, 
                                [userId], (err, row) => {
                                    const totalPagar = row.total || 0;
                                    const previsaoSaldo = saldo + totalReceber - totalPagar;
                                    
                                    // Busca categorias para o filtro
                                    db.all('SELECT * FROM categorias WHERE usuario_id = ? ORDER BY nome', [userId], (err, categorias) => {
                                        // Monta query de transações com filtros
                                        let query = `SELECT t.*, c.nome as categoria_nome, c.cor 
                                                    FROM transacoes t
                                                    LEFT JOIN categorias c ON t.categoria_id = c.id
                                                    WHERE t.usuario_id = ?`;
                                        const params = [userId];
                                        
                                        if (categoria) {
                                            query += ` AND t.categoria_id = ?`;
                                            params.push(categoria);
                                        }
                                        
                                        if (mes) {
                                            query += ` AND strftime('%m', t.data) = ?`;
                                            params.push(mes.padStart(2, '0'));
                                        }
                                        
                                        if (ano) {
                                            query += ` AND strftime('%Y', t.data) = ?`;
                                            params.push(ano);
                                        }
                                        
                                        if (status !== '') {
                                            query += ` AND t.pago = ?`;
                                            params.push(parseInt(status));
                                        }
                                        
                                        query += ` ORDER BY t.data DESC, t.created_at DESC LIMIT 50`;
                                        
                                        db.all(query, params, (err, transacoes) => {
                                            // Despesas por categoria
                                            db.all(`SELECT c.nome, SUM(t.valor) as total, c.cor
                                                    FROM transacoes t
                                                    JOIN categorias c ON t.categoria_id = c.id
                                                    WHERE t.usuario_id = ? AND t.tipo = 'despesa' AND t.pago = 1
                                                    GROUP BY c.id
                                                    ORDER BY total DESC
                                                    LIMIT 5`, 
                                                [userId], (err, despesasCategoria) => {
                                                    db.close();
                                                    
                                                    res.render('dashboard', {
                                                        username: req.session.username,
                                                        totalReceitas,
                                                        totalDespesas,
                                                        saldo,
                                                        totalReceber,
                                                        totalPagar,
                                                        previsaoSaldo,
                                                        transacoes: transacoes || [],
                                                        despesasCategoria: despesasCategoria || [],
                                                        categorias: categorias || [],
                                                        filtros: { categoria, mes, ano, status },
                                                        formatCurrency
                                                    });
                                                });
                                        });
                                });
                        });
                });
        });
    });
});

// Transações
app.get('/transacoes', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    const userId = req.session.userId;
    const tipo = req.query.tipo || 'todos';
    
    // Buscar categorias
    db.all('SELECT * FROM categorias WHERE usuario_id = ? ORDER BY nome', [userId], (err, categorias) => {
        // Buscar transações
        let query = `SELECT t.*, c.nome as categoria_nome, c.cor 
                     FROM transacoes t
                     LEFT JOIN categorias c ON t.categoria_id = c.id
                     WHERE t.usuario_id = ?`;
        
        if (tipo !== 'todos') {
            query += ` AND t.tipo = '${tipo}'`;
        }
        
        query += ' ORDER BY t.data DESC, t.created_at DESC';
        
        db.all(query, [userId], (err, transacoes) => {
            db.close();
            res.render('transacoes', {
                username: req.session.username,
                transacoes: transacoes || [],
                categorias: categorias || [],
                tipoSelecionado: tipo,
                formatCurrency
            });
        });
    });
});

// Nova transação
app.post('/api/transacao', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    const { tipo, categoria_id, descricao, valor, data, pago, data_vencimento, observacoes, recorrente } = req.body;
    
    // Garante que pago seja 1 ou 0
    const pagoValue = (pago === 1 || pago === '1' || pago === true) ? 1 : 0;
    
    // Garante que recorrente seja 1 ou 0
    const recorrenteValue = (recorrente === 1 || recorrente === '1' || recorrente === true) ? 1 : 0;
    
    db.run(`INSERT INTO transacoes (usuario_id, tipo, categoria_id, descricao, valor, data, pago, data_vencimento, observacoes, recorrente)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.session.userId, tipo, categoria_id || null, descricao, valor, data, pagoValue, 
         data_vencimento || null, observacoes || null, recorrenteValue],
        (err) => {
            db.close();
            if (err) {
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true });
        });
});

// Marcar transação como paga
app.post('/api/transacao/:id/pagar', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    
    db.run('UPDATE transacoes SET pago = 1 WHERE id = ? AND usuario_id = ?',
        [req.params.id, req.session.userId], (err) => {
            db.close();
            if (err) {
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true });
        });
});

// Excluir transação
app.delete('/api/transacao/:id', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    
    db.run('DELETE FROM transacoes WHERE id = ? AND usuario_id = ?',
        [req.params.id, req.session.userId], (err) => {
            db.close();
            if (err) {
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true });
        });
});

// Categorias
app.get('/categorias', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    
    db.all('SELECT * FROM categorias WHERE usuario_id = ? ORDER BY tipo, nome', 
        [req.session.userId], (err, categorias) => {
            db.close();
            res.render('categorias', {
                username: req.session.username,
                categorias: categorias || []
            });
        });
});

// Nova categoria
app.post('/api/categoria', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    const { nome, tipo, cor } = req.body;
    
    db.run('INSERT INTO categorias (usuario_id, nome, tipo, cor) VALUES (?, ?, ?, ?)',
        [req.session.userId, nome, tipo, cor],
        (err) => {
            db.close();
            if (err) {
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true });
        });
});

// Excluir categoria
app.delete('/api/categoria/:id', requireAuth, (req, res) => {
    const db = new sqlite3.Database(DATABASE);
    
    db.run('DELETE FROM categorias WHERE id = ? AND usuario_id = ?',
        [req.params.id, req.session.userId], (err) => {
            db.close();
            if (err) {
                return res.json({ success: false, error: err.message });
            }
            res.json({ success: true });
        });
});

// Inicializar e iniciar servidor
initDB();

app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📊 Sistema Financeiro iniciado com sucesso!`);
});

