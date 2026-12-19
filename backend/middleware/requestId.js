const crypto = require('node:crypto');
const logger = require('../utils/logger');

/**
 * Assigns a safe X-Request-Id header and logs structured completion metadata
 * without recording request bodies, headers, tokens, or secrets.
 */
function requestIdMiddleware(req, res, next) {
  const incoming = req.headers['x-request-id'];
  const validIncoming =
    typeof incoming === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incoming) ? incoming : null;
  const requestId = validIncoming || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/health' || req.path === '/ready') return;
    logger.info('http_request', {
      requestId,
      method: req.method,
      path: req.originalUrl?.split('?')[0] || req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
}

module.exports = requestIdMiddleware;
