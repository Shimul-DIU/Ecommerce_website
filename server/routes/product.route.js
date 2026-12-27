import express from "express";
import {
  DisplayProducts,
  getDeals,
  getProductById,
} from "../controller/productController.js";

const productRouter = express.Router();


productRouter.get("/", DisplayProducts);


productRouter.get("/deals", getDeals);
productRouter.get("/:productId", getProductById);

export default productRouter;