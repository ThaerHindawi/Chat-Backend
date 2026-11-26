const { validate, ValidationError, Joi } = require("express-validation");

exports.CreateUser = {
  body: Joi.object({
    fullName: Joi.string().required(),
    email: Joi.string()
      .email({
        tlds: {
          allow: false,
        },
      })
      .required(),
    password: Joi.string().required(),
    birthday: Joi.string(),
  }),
};

exports.UpdateUser = {
  body: Joi.object({
    fullName: Joi.string().required(),
    email: Joi.string().email({
      tlds: {
        allow: false,
      },
    }),
    birthday: Joi.date(),
  }),
};
