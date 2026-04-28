import db from "../models/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const User = db.user;
const Role = db.role;

export const signup = async (req, res) => {
  try {
    const { username, email, password, roles } = req.body;

    const user = await User.create({
      username,
      email,
      password: bcrypt.hashSync(password, 8)
    });

    if (roles) {
      const foundRoles = await Role.findAll({
        where: { name: roles }
      });
      await user.setRoles(foundRoles);
    } else {
      const role = await Role.findOne({
        where: { name: "user" }
      });
      await user.setRoles([role]);
    }

    res.send({ message: "Usuario registrado" });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};

export const signin = async (req, res) => {
  const user = await User.findOne({
    where: { email: req.body.email },
    include: Role
  });

  if (!user) {
    return res.status(404).send({ message: "Usuario no encontrado" });
  }

  const passwordIsValid = bcrypt.compareSync(
    req.body.password,
    user.password
  );

  if (!passwordIsValid) {
    return res.status(401).send({ message: "Password incorrecto" });
  }

  const accessToken = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  await db.refreshToken.create({
    token: refreshToken,
    userId: user.id
  });

  res.send({
    id: user.id,
    email: user.email,
    roles: user.roles.map(r => r.name),
    accessToken,
    refreshToken
  });
};

export const refresh = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(403).send({ message: "No refresh token" });
  }

  const storedToken = await db.refreshToken.findOne({
    where: { token: refreshToken }
  });

  if (!storedToken) {
    return res.status(403).send({ message: "Invalid refresh token" });
  }

  jwt.verify(refreshToken, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).send({ message: "Expired refresh token" });
    }

    const newAccessToken = jwt.sign(
      { id: decoded.id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.send({ accessToken: newAccessToken });
  });
};

export const logout = async (req, res) => {
  const { refreshToken } = req.body;

  await db.refreshToken.destroy({
    where: { token: refreshToken }
  });

  res.send({ message: "Logout exitoso" });
};