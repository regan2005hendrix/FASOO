export interface CartItemInput {
  id: string;
  name: string;
  price: number;
  quantity: number;
  selectedOptions?: string[];
  restaurantName?: string;
}

export interface PricingCouponRule {
  code: string;
  discountType: "percent" | "flat" | "free_delivery";
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  isActive?: boolean;
}

export interface PricingParams {
  items: CartItemInput[];
  couponCode?: string | null;
  orderType?: "Delivery" | "Pickup";
  tipAmount?: number;
  referralDiscountAmount?: number;
  availableCoupons?: PricingCouponRule[];
}

export interface PricingResult {
  itemTotal: number;
  totalQuantity: number;
  discount: number;
  appliedCoupon: string | null;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  tip: number;
  grandTotal: number;
  isEligible: boolean;
  validationErrors: string[];
}

export function calculateBill({
  items = [],
  couponCode = null,
  orderType = "Delivery",
  tipAmount = 0,
  availableCoupons = [],
}: PricingParams): PricingResult {
  const validationErrors: string[] = [];

  // 1. Sanitize items and compute itemTotal
  let totalQuantity = 0;
  let itemTotal = 0;

  for (const item of items) {
    const rawQty = Number(item.quantity) || 1;
    if (rawQty > 10) {
      validationErrors.push(`Quantity for "${item.name}" capped at maximum 10 units.`);
    }
    const qty = Math.min(10, Math.max(1, rawQty));
    const price = Math.max(0, Number(item.price) || 0);

    totalQuantity += qty;
    itemTotal += price * qty;
  }

  // 2. Validate Tip Amount (Max ₹1,000)
  let tip = Math.max(0, Number(tipAmount) || 0);
  if (tip > 1000) {
    validationErrors.push("Tip cannot exceed ₹1,000.");
    tip = 1000;
  }

  // 3. Evaluate Coupon Discount
  let discount = 0;
  let appliedCoupon: string | null = null;
  let isFreeDelApplied = false;
  const normalizedCoupon = couponCode ? couponCode.trim().toUpperCase() : null;

  if (normalizedCoupon) {
    // A. Check dynamic CMS coupons first
    const dynamicMatch = availableCoupons.find(
      (c) => c.code.trim().toUpperCase() === normalizedCoupon && c.isActive !== false
    );

    if (dynamicMatch) {
      if (itemTotal >= dynamicMatch.minOrder) {
        appliedCoupon = dynamicMatch.code.toUpperCase();
        if (dynamicMatch.discountType === "percent") {
          const rawDiscount = Math.round(itemTotal * (dynamicMatch.discountValue / 100));
          discount = dynamicMatch.maxDiscount ? Math.min(dynamicMatch.maxDiscount, rawDiscount) : rawDiscount;
        } else if (dynamicMatch.discountType === "flat") {
          discount = Math.min(itemTotal, dynamicMatch.discountValue);
        } else if (dynamicMatch.discountType === "free_delivery") {
          isFreeDelApplied = true;
        }
      } else {
        validationErrors.push(`${dynamicMatch.code} requires a minimum order of ₹${dynamicMatch.minOrder}.`);
      }
    }
    // B. Fallback to hardcoded core coupons if not dynamically matched
    else if (normalizedCoupon === "DINNER40") {
      if (itemTotal >= 499) {
        discount = Math.min(250, Math.round(itemTotal * 0.4));
        appliedCoupon = "DINNER40";
      } else {
        validationErrors.push("DINNER40 requires a minimum order of ₹499.");
      }
    } else if (normalizedCoupon === "FIRST20") {
      discount = Math.min(150, Math.round(itemTotal * 0.2));
      appliedCoupon = "FIRST20";
    } else if (normalizedCoupon === "FREEDEL") {
      if (itemTotal >= 399) {
        appliedCoupon = "FREEDEL";
        isFreeDelApplied = true;
      } else {
        validationErrors.push("FREEDEL requires a minimum order of ₹399.");
      }
    } else if (normalizedCoupon === "FAMILY500") {
      if (itemTotal >= 1499) {
        discount = 500;
        appliedCoupon = "FAMILY500";
      } else {
        validationErrors.push("FAMILY500 requires a minimum order of ₹1499 for family feasts & combo meals.");
      }
    } else if (normalizedCoupon === "FASOO100") {
      if (itemTotal >= 599) {
        discount = 100;
        appliedCoupon = "FASOO100";
      } else {
        validationErrors.push("FASOO100 requires a minimum order of ₹599.");
      }
    }
    // C. Referral & Reward Vouchers
    else if (
      /^REWARD-150-[A-Z0-9]{4,12}$/.test(normalizedCoupon) ||
      /^(FASOO|REF)-[A-Z0-9]{4,10}$/.test(normalizedCoupon) ||
      /^FASOO[A-Z0-9]{4,10}$/.test(normalizedCoupon)
    ) {
      if (itemTotal >= 450) {
        discount = 150;
        appliedCoupon = normalizedCoupon;
      } else {
        validationErrors.push(`Referral coupon "${normalizedCoupon}" requires a minimum order of ₹450.`);
      }
    } else {
      validationErrors.push(`Coupon code "${normalizedCoupon}" is not recognized.`);
    }
  }

  // 4. Delivery Fee Calculation
  const isPickup = orderType === "Pickup";
  const isTrialItem = items.length > 0 && itemTotal === 1;
  const isFreeDelivery =
    isPickup ||
    isTrialItem ||
    isFreeDelApplied ||
    (appliedCoupon === "FREEDEL" && itemTotal >= 399);
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : 35;

  // 5. Platform Fee
  const platformFee = items.length === 0 ? 0 : isTrialItem ? 0 : 5;

  // 6. Taxes (GST 5% on discounted item total)
  const taxableAmount = Math.max(0, itemTotal - discount);
  const taxes = items.length === 0 ? 0 : isTrialItem ? 0 : Math.round(taxableAmount * 0.05);

  // 7. Grand Total
  const grandTotal = items.length === 0 ? 0 : itemTotal - discount + deliveryFee + platformFee + taxes + tip;

  return {
    itemTotal,
    totalQuantity,
    discount,
    appliedCoupon,
    deliveryFee,
    platformFee,
    taxes,
    tip,
    grandTotal,
    isEligible: validationErrors.length === 0,
    validationErrors,
  };
}
