import express from "express";
import rateLimit from "express-rate-limit";
import { subscribeToNewsletter } from "../controller/newsletterController.js";

const newsletterRouter = express.Router();

newsletterRouter.post(
  "/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  subscribeToNewsletter
);

export default newsletterRouter;
