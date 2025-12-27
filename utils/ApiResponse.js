export default class ApiResponse {
  constructor(statusCode, message, data = null, meta = null) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;

    if (data !== null) {
      this.data = data;
    }

    if (meta !== null) {
      this.meta = meta;
    }

    this.timestamp = new Date().toISOString();
  }
}
