import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import { CharacterDatabase } from './db/database';
import { createCompendiumRouter } from './routes/compendium.routes';
import { createCharactersRouter } from './routes/characters.routes';

export function createApp(dbPath?: string) {
  const app = express();
  const db = new CharacterDatabase(dbPath);

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dnd2024-character-creator-api' });
  });

  app.use('/api/compendium', createCompendiumRouter());
  app.use('/api/characters', createCharactersRouter(db));

  // Serve built frontend if available (single-port production mode)
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor.', message: err.message });
  });

  return { app, db };
}
