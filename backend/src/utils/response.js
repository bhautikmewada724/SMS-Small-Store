const sendResponse = (res, statusCode, data, message = null, error = null) => {
  const response = {
    success: statusCode < 400,
    ...(data && { data }),
    ...(message && { message }),
    ...(error && { error })
  };
  
  return res.status(statusCode).json(response);
};

const sendSuccess = (res, data, message = null) => {
  return sendResponse(res, 200, data, message);
};

const sendCreated = (res, data, message = 'Created successfully') => {
  return sendResponse(res, 201, data, message);
};

const sendError = (res, statusCode = 500, error = 'Internal server error') => {
  return sendResponse(res, statusCode, null, null, error);
};

const sendNotFound = (res, error = 'Resource not found') => {
  return sendResponse(res, 404, null, null, error);
};

const sendBadRequest = (res, error = 'Bad request') => {
  return sendResponse(res, 400, null, null, error);
};

const sendUnauthorized = (res, error = 'Unauthorized') => {
  return sendResponse(res, 401, null, null, error);
};

const sendForbidden = (res, error = 'Forbidden') => {
  return sendResponse(res, 403, null, null, error);
};

module.exports = {
  sendResponse,
  sendSuccess,
  sendCreated,
  sendError,
  sendNotFound,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden
};
