export class AppError extends Error {
    constructor(message, statusCode = 500) {
        SuppressedError(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor)
    }
}