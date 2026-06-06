const express = require('express');
const cors = require('cors');
const path = require('path');

// Carrega variáveis do .env
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middlewares ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Serve o frontend (pm-agent.html) na raiz
app.use(express.static(path.join(__dirname, 'public')));

// ─── Rota: proxy para a API da Anthropic ──────────────────────
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY não configurada no servidor.' });
  }

  const { model, max_tokens, system, messages } = req.body;

  // Validação básica
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Campo "messages" é obrigatório e deve ser um array.' });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model || 'claude-haiku-4-5-20251001',
        max_tokens: max_tokens || 1000,
        system,
        messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Erro da API Anthropic:', data);
      return res.status(response.status).json({ error: data?.error?.message || 'Erro na API Anthropic.' });
    }

    res.json(data);
  } catch (err) {
    console.error('Erro interno:', err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// ─── Rota de health check ──────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Inicializa servidor ───────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ PM Command Center rodando em http://localhost:${PORT}`);
});
