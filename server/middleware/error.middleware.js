import logger from '../utils/logger.js';

export const errorHandler = (err, req, res, next) => {
  // Handle every possible shape of "err"
  const realErr = err instanceof Error ? err : new Error(String(err) || 'Unknown error');

  console.error('════════════════════════════════════════');
  console.error('❌ ERROR at:', req.method, req.originalUrl);
  console.error('  Name     :', realErr.name);
  console.error('  Message  :', realErr.message);
  console.error('  Code     :', realErr.code);
  console.error('  HTTP     :', realErr.http_code || realErr.status || 500);
  console.error('  Stack    :');
  console.error(realErr.stack);
  console.error('  Raw err  :', err);
  console.error('════════════════════════════════════════');

  // Multer-specific
  if (realErr.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: `Upload error: ${realErr.message} (code: ${realErr.code})`,
    });
  }

  // Cloudinary errors
  if (realErr.http_code) {
    return res.status(realErr.http_code).json({
      success: false,
      message: realErr.message,
    });
  }

  // Mongoose validation
  if (realErr.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: Object.values(realErr.errors).map((e) => e.message).join(', '),
    });
  }

  // JWT errors
  if (realErr.name === 'JsonWebTokenError' || realErr.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  res.status(realErr.status || 500).json({
    success: false,
    message: realErr.message || 'Internal server error',
  });
};