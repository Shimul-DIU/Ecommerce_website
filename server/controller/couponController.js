import mongoose from "mongoose";
import Coupon from "../model/coupon.js";
import {
  calculateCouponDiscount,
  couponEligibilityFilter,
} from "./couponPricing.js";

const parseCoupon = (body = {}) => {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const discountType = body.discountType;
  const discountValue = Number(body.discountValue);
  const minOrderAmount = Number(body.minOrderAmount);
  const usageLimit = Number(body.usageLimit);
  const expiresAt = new Date(body.expiresAt);

  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return { error: "Coupon code must be 3-30 letters or numbers." };
  }
  if (!["percentage", "fixed_amount"].includes(discountType)) {
    return { error: "Choose a valid discount type." };
  }
  if (
    !Number.isFinite(discountValue) ||
    discountValue <= 0 ||
    (discountType === "percentage" && discountValue > 100)
  ) {
    return { error: "Enter a valid discount value." };
  }
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
    return { error: "Minimum order amount must be zero or greater." };
  }
  if (!Number.isInteger(usageLimit) || usageLimit < 1) {
    return { error: "Usage limit must be a positive whole number." };
  }
  if (!Number.isFinite(expiresAt.getTime())) {
    return { error: "Choose a valid expiry date." };
  }
  if (expiresAt <= new Date()) {
    return { error: "Expiry date must be in the future." };
  }
  if (typeof body.isActive !== "boolean") {
    return { error: "Choose whether the coupon is active." };
  }

  return {
    value: {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      usageLimit,
      expiresAt,
      isActive: body.isActive,
    },
  };
};

export const validateCoupon = async (req, res) => {
  try {
    const code =
      typeof req.body?.code === "string"
        ? req.body.code.trim().toUpperCase()
        : "";
    const subtotal = Number(req.body?.subtotal);
    if (!code || !Number.isFinite(subtotal) || subtotal <= 0) {
      return res.status(400).json({ message: "Enter a coupon code and valid subtotal." });
    }

    const coupon = await Coupon.findOne(
      couponEligibilityFilter(code, subtotal)
    ).lean();
    if (!coupon) {
      return res.status(400).json({
        message: "Coupon is invalid, expired, inactive, or its conditions are not met.",
      });
    }

    return res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        discountAmount: calculateCouponDiscount(coupon, subtotal),
      },
    });
  } catch (error) {
    console.error("Coupon validation failed:", error);
    return res.status(500).json({ message: "Could not validate the coupon." });
  }
};

export const getAdminCoupons = async (_req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, data: coupons });
  } catch (error) {
    console.error("Failed to fetch coupons:", error);
    return res.status(500).json({ message: "Failed to fetch coupons." });
  }
};

export const createCoupon = async (req, res) => {
  const parsed = parseCoupon(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const coupon = await Coupon.create(parsed.value);
    return res.status(201).json({ success: true, data: coupon });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That coupon code already exists." });
    }
    console.error("Failed to create coupon:", error);
    return res.status(500).json({ message: "Failed to create coupon." });
  }
};

export const updateCoupon = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.couponId)) {
    return res.status(400).json({ message: "Invalid coupon ID." });
  }
  const parsed = parseCoupon(req.body);
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const coupon = await Coupon.findByIdAndUpdate(
      req.params.couponId,
      { $set: parsed.value },
      { new: true, runValidators: true }
    );
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found." });
    }
    return res.status(200).json({ success: true, data: coupon });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That coupon code already exists." });
    }
    console.error("Failed to update coupon:", error);
    return res.status(500).json({ message: "Failed to update coupon." });
  }
};

export const deleteCoupon = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.couponId)) {
    return res.status(400).json({ message: "Invalid coupon ID." });
  }

  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.couponId);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found." });
    }
    return res.status(200).json({ success: true, message: "Coupon deleted." });
  } catch (error) {
    console.error("Failed to delete coupon:", error);
    return res.status(500).json({ message: "Failed to delete coupon." });
  }
};
