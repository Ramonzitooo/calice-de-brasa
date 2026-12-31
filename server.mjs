import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const distPrefix = distDir.endsWith(path.sep) ? distDir : distDir + path.sep;
const rawPort = process.env.PORT;
const preferredPort =
  rawPort !== undefined && rawPort !== '' && Number.isFinite(Number(rawPort))
    ? Number(rawPort)
    : 4173;
const shouldOpen = process.argv.includes('--open');

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.webmanifest']);
const MAX_COMPRESS_CACHE_ENTRIES = 32;
// Bounded LRU cache keyed by "${filePath}|${encoding}", invalidated on size/mtimeMs change.
const compressedCache = new Map();

function sendText(res, status, message, method, extraHeaders = {}) {
  const body = Buffer.from(message, 'utf8');
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': String(body.length),
    ...extraHeaders,
  });
  res.end(method === 'HEAD' ? undefined : body);
}

function sendJson(res, status, payload, method, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(body.length),
    ...extraHeaders,
  });
  res.end(method === 'HEAD' ? undefined : body);
}

function parseRequestPath(rawUrl) {
  const cleanUrl = (rawUrl || '/').split('?')[0].split('#')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(cleanUrl);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) {
    return null;
  }
  return decoded.startsWith('/') ? decoded : `/${decoded}`;
}

function countAssetsRecursive(dirPath) {
  let count = 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isFile()) {
        count += 1;
      } else if (entry.isDirectory()) {
        count += countAssetsRecursive(fullPath);
      }
    }
  } catch {
    return count;
  }
  return count;
}

function getHealthSnapshot() {
  let distExists = false;
  try {
    const stat = fs.statSync(path.join(distDir, 'index.html'));
    distExists = stat.isFile();
  } catch {
    distExists = false;
  }
  const assetCount = distExists ? countAssetsRecursive(path.join(distDir, 'assets')) : 0;
  return {
    status: distExists ? 'ok' : 'degraded',
    uptime: process.uptime(),
    distExists,
    assetCount,
  };
}

function resolveFilePath(decodedPath) {
  const rel = decodedPath === '/' ? '/index.html' : decodedPath;
  const resolved = path.resolve(distDir, '.' + rel);
  if (!resolved.startsWith(distPrefix)) {
    return null;
  }

  try {
    const stat = fs.statSync(resolved);
    if (stat.isFile()) {
      return { filePath: resolved, stat, isSpaFallback: false };
    }
  } catch {
    // Fall through to SPA fallback check for extensionless routes.
  }

  if (!path.extname(resolved)) {
    const fallback = path.join(distDir, 'index.html');
    if (fallback.startsWith(distPrefix)) {
      try {
        const stat = fs.statSync(fallback);
        if (stat.isFile()) {
          return { filePath: fallback, stat, isSpaFallback: true };
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

function negotiateEncoding(acceptEncodingHeader, isCompressible) {
  if (!isCompressible || !acceptEncodingHeader) return 'identity';
  const qualities = new Map();
  const tokens = String(acceptEncodingHeader).toLowerCase().split(',');
  for (const token of tokens) {
    const parts = token.trim().split(';');
    const name = parts[0].trim();
    if (!name) continue;
    let q = 1;
    for (let i = 1; i < parts.length; i += 1) {
      const param = parts[i].trim();
      if (param.startsWith('q=')) {
        const parsedQ = Number(param.slice(2));
        q = Number.isFinite(parsedQ) ? parsedQ : 0;
      }
    }
    qualities.set(name, q);
  }
  const brQ = qualities.has('br') ? qualities.get('br') : (qualities.get('*') ?? 0);
  if (brQ > 0) return 'br';
  const gzipQ = qualities.has('gzip') ? qualities.get('gzip') : (qualities.get('*') ?? 0);
  if (gzipQ > 0) return 'gzip';
  return 'identity';
}

function buildEtag(stat, encoding) {
  const sizeHex = Math.max(0, Math.floor(stat.size)).toString(16);
  const mtimeHex = Math.max(0, Math.floor(stat.mtimeMs)).toString(16);
  return `"${sizeHex}-${mtimeHex}-${encoding}"`;
}

function matchesIfNoneMatch(headerValue, etag) {
  if (!headerValue) return false;
  const raw = String(headerValue).trim();
  if (raw === '*') return true;
  return raw.split(',').some((candidate) => {
    const token = candidate.trim();
    return token === etag || (token.startsWith('W/') && token.slice(2).trim() === etag);
  });
}

function getCacheControl(filePath, isSpaFallback) {
  if (isSpaFallback) return 'no-cache';
  const relPosix = path.relative(distDir, filePath).split(path.sep).join('/');
  if (relPosix === 'index.html') return 'no-cache';
  if (relPosix.startsWith('assets/')) return 'public, max-age=31536000, immutable';
  if (relPosix.startsWith('art/')) return 'public, max-age=3600, must-revalidate';
  return 'public, max-age=3600, must-revalidate';
}

function getCachedCompressed(cacheKey, stat) {
  const entry = compressedCache.get(cacheKey);
  if (!entry) return null;
  if (entry.size !== stat.size || entry.mtimeMs !== stat.mtimeMs) {
    compressedCache.delete(cacheKey);
    return null;
  }
  compressedCache.delete(cacheKey);
  compressedCache.set(cacheKey, entry);
  return entry.data;
}

function setCachedCompressed(cacheKey, stat, data) {
  if (compressedCache.has(cacheKey)) {
    compressedCache.delete(cacheKey);
  }
  while (compressedCache.size >= MAX_COMPRESS_CACHE_ENTRIES) {
    const oldestKey = compressedCache.keys().next().value;
    if (oldestKey === undefined) break;
    compressedCache.delete(oldestKey);
  }
  compressedCache.set(cacheKey, {
    size: stat.size,
    mtimeMs: stat.mtimeMs,
    data,
  });
}

function compressBuffer(data, encoding, callback) {
  if (encoding === 'br') {
    zlib.brotliCompress(
      data,
      {
        params: {
          [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
        },
      },
      callback,
    );
    return;
  }
  if (encoding === 'gzip') {
    zlib.gzip(data, callback);
    return;
  }
  callback(null, data);
}

const server = http.createServer((req, res) => {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', method, { Allow: 'GET, HEAD' });
    return;
  }

  const decodedPath = parseRequestPath(req.url);
  if (decodedPath === null) {
    sendText(res, 400, 'Bad Request', method);
    return;
  }

  if (decodedPath === '/api/health') {
    const health = getHealthSnapshot();
    sendJson(res, health.distExists ? 200 : 503, health, method, {
      'Cache-Control': 'no-store',
    });
    return;
  }

  const resolved = resolveFilePath(decodedPath);
  if (!resolved) {
    sendText(res, 404, 'Not found', method);
    return;
  }

  const { filePath, stat, isSpaFallback } = resolved;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const isCompressible = COMPRESSIBLE_EXTS.has(ext);
  const encoding = negotiateEncoding(req.headers['accept-encoding'], isCompressible);
  const etag = buildEtag(stat, encoding);
  const cacheControl = getCacheControl(filePath, isSpaFallback);

  if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
    res.writeHead(304, {
      ...SECURITY_HEADERS,
      ETag: etag,
      'Cache-Control': cacheControl,
      Vary: 'Accept-Encoding',
    });
    res.end();
    return;
  }

  const sendPayload = (payload) => {
    const headers = {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Content-Length': String(payload.length),
      ETag: etag,
      'Cache-Control': cacheControl,
      Vary: 'Accept-Encoding',
    };
    if (encoding !== 'identity') {
      headers['Content-Encoding'] = encoding;
    }
    res.writeHead(200, headers);
    res.end(method === 'HEAD' ? undefined : payload);
  };

  if (encoding !== 'identity') {
    const cacheKey = `${filePath}|${encoding}`;
    const cached = getCachedCompressed(cacheKey, stat);
    if (cached) {
      sendPayload(cached);
      return;
    }
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        sendText(res, readErr.code === 'ENOENT' ? 404 : 500, readErr.code === 'ENOENT' ? 'Not found' : 'Internal server error', method);
        return;
      }
      compressBuffer(data, encoding, (compErr, compressed) => {
        if (compErr) {
          sendText(res, 500, 'Internal server error', method);
          return;
        }
        setCachedCompressed(cacheKey, stat, compressed);
        sendPayload(compressed);
      });
    });
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendText(res, err.code === 'ENOENT' ? 404 : 500, err.code === 'ENOENT' ? 'Not found' : 'Internal server error', method);
      return;
    }
    sendPayload(data);
  });
});

function startServer(port) {
  server.once('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && port !== 0) {
      startServer(0);
    } else {
      console.error('Erro ao iniciar servidor:', err);
      process.exit(1);
    }
  });

  server.listen(port, '127.0.0.1', () => {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    const url = `http://127.0.0.1:${actualPort}`;
    console.log(`Dark Brazilian Folklore Edition rodando em ${url}`);
    console.log('Feche esta janela ou pressione Ctrl+C para encerrar o jogo.');
    if (shouldOpen && process.platform === 'win32') {
      exec(`cmd /c start "" "${url}"`);
    }
  });
}

startServer(preferredPort);
