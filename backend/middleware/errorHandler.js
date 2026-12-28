// Central error handler — catches all errors passed via next(err)
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let statusCode = err.status || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message;

  // Mongoose bad ObjectId
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found';
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  if (['MongoServerSelectionError','MongooseServerSelectionError','MongoNetworkError','MongoNetworkTimeoutError','MongoNotConnectedError','MongoTopologyClosedError'].includes(err.name) || (err.name==='MongooseError'&&/bufferCommands|initial connection/i.test(err.message))) {
    return res.status(503).json({message:'Database temporarily unavailable',stack:null});
  }
  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    console.error(err);
    message = 'Internal server error';
  }
  res.status(statusCode).json({
    message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = { errorHandler };
