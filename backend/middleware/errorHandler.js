module.exports = (err, req, res, next) => {
  const status = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const isDev = process.env.NODE_ENV === 'development';

  if (status >= 500) {
    console.error(`[Error ${status}] ${req.method} ${req.originalUrl}:`, err.message);
  }

  const message =
    isProd && status >= 500
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  res.status(status).json({
    success: false,
    message,
    ...(isDev && { stack: err.stack }),
  });
};
