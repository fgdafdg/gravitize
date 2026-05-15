import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createBareServer } from '@tomphttp/bare-server-node';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { uvPath } from '@titaniumnetwork-dev/ultraviolet';
import fs from 'fs';

import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  
  // Initialize Bare Server
  const bareServer = createBareServer('/bare/');

  // Serve Ultraviolet static files
  app.use('/uv/', express.static(uvPath));
  
  app.get('/uv/service/*', (req, res) => {
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <body style="font-family: sans-serif; text-align: center; padding: 50px;">
          <h2>Service Worker Not Active</h2>
          <p>The Service Worker failed to intercept this proxy request.</p>
          <button onclick="navigator.serviceWorker.getRegistrations().then(r => Promise.all(r.map(sw => sw.unregister()))).then(() => window.location.reload())" style="padding: 10px 20px; font-size: 16px;">Format & Reload</button>
        </body>
      </html>
    `);
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, config } = req.body;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: messages,
        config: config || {},
      });
      res.json({ text: response.text });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer();

  server.on('request', (req, res) => {
    if (bareServer.shouldRoute(req)) {
      console.log('Bare request:', req.url);
      bareServer.routeRequest(req, res);
    } else {
      app(req, res);
    }
  });

  server.on('upgrade', (req, socket, head) => {
    if (bareServer.shouldRoute(req)) {
      bareServer.routeUpgrade(req, socket, head);
    } 
    // Leave Vite to handle other upgrades
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
