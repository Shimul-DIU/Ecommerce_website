import express from "express";
import { getActiveBanners } from "../controller/bannerController.js";

const bannerRouter = express.Router();

bannerRouter.get("/", getActiveBanners);

export default bannerRouter;
