import test from "node:test";
import assert from "node:assert/strict";
import { calculateCouponDiscount } from "./couponPricing.js";

test("calculates percentage coupon discounts", () => {
  assert.equal(
    calculateCouponDiscount(
      { discountType: "percentage", discountValue: 15 },
      1000
    ),
    150
  );
});

test("caps fixed discounts at the subtotal", () => {
  assert.equal(
    calculateCouponDiscount(
      { discountType: "fixed_amount", discountValue: 500 },
      200
    ),
    200
  );
});

test("rounds percentage discounts to two decimal places", () => {
  assert.equal(
    calculateCouponDiscount(
      { discountType: "percentage", discountValue: 12.5 },
      99.99
    ),
    12.5
  );
});
