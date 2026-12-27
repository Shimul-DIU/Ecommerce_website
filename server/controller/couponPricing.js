export const calculateCouponDiscount = (coupon, subtotal) => {
  const amount =
    coupon.discountType === "percentage"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;
  return Math.min(subtotal, Math.round(amount * 100) / 100);
};

export const couponEligibilityFilter = (code, subtotal, now = new Date()) => ({
  code,
  isActive: true,
  minOrderAmount: { $lte: subtotal },
  expiresAt: { $gt: now },
  $or: [
    { usageLimit: null },
    { $expr: { $lt: ["$usageCount", "$usageLimit"] } },
  ],
});
