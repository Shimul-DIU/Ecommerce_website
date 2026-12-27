import express from "express";
import rateLimit from "express-rate-limit";
import { validateCoupon } from "../controller/couponController.js";

const couponRouter = express.Router();
const validationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

couponRouter.post("/validate", validationLimiter, validateCoupon);

export default couponRouter;
