const { validate, ValidationError, Joi } = require('express-validation')

exports.Login = {
  body: Joi.object({
    email: Joi.string().email({
      tlds: {
        allow: false
      }
    }).required(),
    password: Joi.string().required(),
  })
};

exports.RequestReset = {
  body: Joi.object({
    email: Joi.string().email({
      tlds: {
        allow: false
      }
    }).required()
  })
};

exports.ResetPassword = {
  body: Joi.object({
    resetToken: Joi.string().required(),
    oldPassword: Joi.string().required(),
    newPassword: Joi.string().required(),
  })
};