import Fastify from 'fastify';
import dotenv from 'dotenv';
import { refreshPrices, getPrices } from './openrouter';

dotenv.config();

const app = Fastify({ logger: true });

app.get('/healthz', async () => ({ status: 'ok' }));

const port = Number(process.env.PORT || 8787);
app.listen({ port, host: '0.0.0.0' }).catch((e) => {
  app.log.error(e); process.exit(1);
});

app.get('/prices', async () => getPrices());

app.addHook('onReady', async () => {
  try { await refreshPrices(); app.log.info('Price cache loaded'); }
  catch (e) { app.log.error(e); }
});
