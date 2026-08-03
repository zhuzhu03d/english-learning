function errorHandler(err, req, res, next) {
  console.error('[Server Error]', err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // 审计 M1：不再仅凭 NODE_ENV=development 就向客户端泄露内部错误信息。
  // 必须显式设置 ALLOW_DEV_ERROR_LEAK=true 才暴露，避免 dev/staging 实例意外暴露 schema。
  var allowLeak = process.env.ALLOW_DEV_ERROR_LEAK === 'true';

  // Determine client-facing message
  var clientMessage = '服务器内部错误';
  if (err.status && err.status < 500) {
    // 4xx errors are safe to expose
    clientMessage = err.message || clientMessage;
  } else if (allowLeak) {
    // Only expose internal errors with explicit flag
    clientMessage = err.message || clientMessage;
  }

  res.status(err.status || 500).json({
    error: clientMessage
  });
}

module.exports = errorHandler;
