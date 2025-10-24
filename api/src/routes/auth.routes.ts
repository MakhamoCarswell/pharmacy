import { Router } from "express";
import {
  createAuth,
  getAuths,
  getAuthById,
  deleteAuth,
  updateAuth,
  registerUser,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
  logout
} from "../controllers/auth.controller";

const authRouters = Router();

authRouters.post("/", createAuth);
authRouters.get("/", getAuths);
authRouters.get("/:id", getAuthById);
authRouters.put("/:id", updateAuth);
authRouters.delete("/:id", deleteAuth);
authRouters.post("/register", registerUser);
authRouters.post("/login", login);
authRouters.post("/forgotPassword", forgotPassword);
authRouters.post("/resetPassword", resetPassword);
authRouters.post("/changePassword", changePassword);
authRouters.post("/logout", logout);
export default authRouters;
