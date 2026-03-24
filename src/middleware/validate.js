const { ZodError } = require('zod');
const { AppError } = require('./errorHandler');

const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const messages = error.errors.map((e) => `${e.path.join('.') || 'Field'}: ${e.message}`).join(', ');
      next(new AppError(messages, 400));
    } else {
      next(error);
    }
  }
};

module.exports = validate;
