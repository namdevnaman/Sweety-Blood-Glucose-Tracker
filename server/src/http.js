export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** Wrap an async route so rejected promises reach the error middleware. */
export function route(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}
