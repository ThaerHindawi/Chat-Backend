exports.superAdmin = (req, res, next) => {
  if (req.user.role === "SUPER_ADMIN") {
    return next();
  }
  return res.status(401).send({
    error: "access denied",
  });
};

exports.admin = (req, res, next) => {
  if (req.user.role === "SUPER_ADMIN" || req.user.role === "ADMIN") {
    return next();
  }
  return res.status(401).send({
    error: "access denied",
  });
};

exports.user = (req, res, next) => {
  if (
    req.user.role === "SUPER_ADMIN" ||
    req.user.role === "ADMIN" ||
    req.user.role === "USER"
  ) {
    return next();
  }
  return res.status(401).send({
    error: "access denied",
  });
};

exports.guest = (req, res, next) => {
  if (
    req.user.role === "SUPER_ADMIN" ||
    req.user.role === "ADMIN" ||
    req.user.role === "USER" ||
    req.user.role === "GUEST"
  ) {
    return next();
  }
  return res.status(401).send({
    error: "access denied",
  });
};
