import db from "../models/index.js";

export const checkDuplicateUsernameOrEmail = async (req, res, next) => {
  const userByUsername = await db.user.findOne({
    where: { username: req.body.username }
  });

  if (userByUsername) {
    return res.status(400).send({ message: "Username en uso" });
  }

  const userByEmail = await db.user.findOne({
    where: { email: req.body.email }
  });

  if (userByEmail) {
    return res.status(400).send({ message: "Email en uso" });
  }

  next();
};