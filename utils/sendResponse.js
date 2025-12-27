import ApiResponse from "./ApiResponse.js";

export const sendResponse = (res, statusCode, message, data = null) => {
  const response = new ApiResponse(statusCode, message, data);
  return res.status(statusCode).json(response);
};
