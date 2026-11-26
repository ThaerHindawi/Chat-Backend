module.exports = (req, res, next) => {
  const role = req.user.role;

  // Guests have no email — skip verification
  if (role === "GUEST") return next();

  // Admins are always allowed
  if (role === "ADMIN" || role === "SUPER_ADMIN") return next();

  // For USER role, check emailVerified
  if (!req.user.emailVerified) {
    return res.status(403).send({
      error: "email_not_verified",
    });
  }

  return next();
};
