// Recibe los hooks http de Claude Code y reenvía el estado a la página por SSE.
// Arranque: node oficina/server.js  →  http://localhost:4545
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve, sep } from 'node:path';
import { estadoInicial, aplicarEvento, ultimoMensaje } from './estado.js';

const PORT = Number(process.env.PORT) || 4545;
const LIMITE = 1024 * 1024;
const dir = new URL('.', import.meta.url);
const estado = estadoInicial();
const clientes = new Set();

const PROYECTOS = resolve(homedir(), '.claude', 'projects') + sep;

// Solo historiales de Claude Code: la ruta llega en el POST y no debe abrir cualquier archivo.
async function leerInforme(ruta) {
  if (typeof ruta !== 'string') return '';
  const r = resolve(ruta);
  if (!r.startsWith(PROYECTOS) || !r.endsWith('.jsonl')) return '';
  try { return ultimoMensaje(await readFile(r, 'utf8')); } catch { return ''; }
}

const enviar = (res) => res.write(`data: ${JSON.stringify(estado)}\n\n`);

async function servirArchivo(res, ruta, tipo) {
  res.writeHead(200, { 'Content-Type': `${tipo}; charset=utf-8` });
  res.end(await readFile(new URL(ruta, dir)));
}

createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/') return await servirArchivo(res, 'public/index.html', 'text/html');
    if (req.method === 'GET' && req.url === '/estado.js') return await servirArchivo(res, 'estado.js', 'text/javascript');

    if (req.method === 'GET' && req.url === '/eventos') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      clientes.add(res);
      enviar(res);
      req.on('close', () => clientes.delete(res));
      return;
    }

    if (req.method === 'POST' && req.url === '/evento') {
      let cuerpo = '';
      req.setEncoding('utf8'); // decodifica bien aunque una ñ o un emoji quede partido entre dos trozos
      for await (const trozo of req) {
        cuerpo += trozo;
        if (cuerpo.length > LIMITE) { res.writeHead(413).end(); return; }
      }
      let ev;
      try { ev = JSON.parse(cuerpo); } catch { ev = null; }
      if (!ev?.hook_event_name) { res.writeHead(400, { 'Content-Type': 'application/json' }).end('{"error":"evento inválido"}'); return; }
      if (ev.hook_event_name === 'SubagentStop' && !ev.last_assistant_message) ev.last_assistant_message = await leerInforme(ev.agent_transcript_path);
      aplicarEvento(estado, ev);
      clientes.forEach(enviar);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}'); // los hooks http esperan JSON
      return;
    }

    res.writeHead(404).end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Oficina en http://localhost:${PORT}`));
