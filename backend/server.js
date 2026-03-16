import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import chatRoutes from './chatRoutes.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

app.use('/api/chat', chatRoutes);
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
