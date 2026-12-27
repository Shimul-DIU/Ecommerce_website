// models/orderModel.js
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    items: {
      type: [orderItemSchema],
      default: [],
    },
    productSnapshot: {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      name: { type: String, required: true },
      image: { type: String },
      price: { type: Number, required: true },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    subtotal: {
      type: Number,
      required: true,
    },
    deliveryCharge: {
      type: Number,
      required: true,
      default: 60,
    },
    total: {
      type: Number,
      required: true,
    },
    coupon: {
      code: { type: String, trim: true, default: null },
      discountAmount: { type: Number, min: 0, default: 0 },
    },
    customer: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },
    payment: {
      method: {
        type: String,
        required: true,
        enum: ["bkash", "nagad", "cod"],
      },
      mobileNumber: { type: String, default: null },
      transactionId: { type: String, default: null },
    },
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    estimatedDelivery: {
        type: Date,
        default:()=>{
          const date = new Date();
          date.setDate(date.getDate() + 3);
          return date;
        }
      },
    },


  {timestamps: true}


);

const Order = mongoose.model("Order", orderSchema);

export default Order;