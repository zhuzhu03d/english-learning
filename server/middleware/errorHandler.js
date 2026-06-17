function errorHandler(err, req, res, next) {
  console.error('[Server Error]', err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Determine client-facing message
  var clientMessage = '服务器内部错误';
  if (err.status && err.status < 500) {
    // 4xx errors are safe to expose
    clientMessage = err.message || clientMessage;
  } else if (process.env.NODE_ENV === 'development') {
    // Only expose internal errors in development
    clientMessage = err.message || clientMessage;
  }

  res.status(err.status || 500).json({
    error: clientMessage
  });
}

module.exports = errorHandler;
