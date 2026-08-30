// 携带 HTTP 状态码的自定义错误类
// Custom error class carrying an HTTP status code
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// 包装异步处理器，把 Promise 拒绝转发给错误中间件并返回该 Promise
// Wrap async handlers to forward rejected promises to the error middleware and return that promise
const asyncHandler = (fn) => (req, res, next) => {
  return Promise.resolve(fn(req, res, next)).catch(next);
};

// 统一错误处理中间件，返回 JSON 错误响应
// Central error-handling middleware that returns a JSON error response
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
};

module.exports = { AppError, asyncHandler, errorHandler };
