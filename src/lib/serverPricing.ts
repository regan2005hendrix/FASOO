import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateBill, type CartItemInput, type PricingCouponRule, type PricingResult } from "@/lib/pricing";
import { fetchSanityCouponsWithExpiry } from "@/lib/coupons";

export interface MenuCatalogRow {
  id: string;
  name: string | null;
  dish_title: string | null;
  slug: string | null;
  price: number;
  restaurant_id: string | null;
}

export interface VerifiedOrderItem {
  item: CartItemInput;
  matchedDbItem: MenuCatalogRow;
  unitPrice: number;
  qty: number;
}

export type ServerPricingOutcome =
  | {
      ok: true;
      verifiedOrderItems: VerifiedOrderItem[];
      pricing: PricingResult;
      dbMenuItems: MenuCatalogRow[];
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

/**
 * Resolves cart items against authoritative `menu_items` catalog prices and validates quantities.
 */
export async function resolveAndCalculateServerBill(
  db: SupabaseClient,
  params: {
    items: unknown;
    couponCode?: string | null;
    orderType?: string;
    tipAmount?: unknown;
  }
): Promise<ServerPricingOutcome> {
  const { items, couponCode = null, orderType = "Delivery", tipAmount = 0 } = params;

  if (!Array.isArray(items) || items.length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Your cart is empty. Please add gourmet dishes to proceed.",
    };
  }

  const { data: dbMenuItems, error: menuErr } = await db
    .from("menu_items")
    .select("id, name, dish_title, slug, price, restaurant_id");

  if (menuErr || !dbMenuItems) {
    return {
      ok: false,
      status: 503,
      error: "Menu catalog is temporarily unavailable.",
    };
  }

  const verifiedOrderItems: VerifiedOrderItem[] = [];
  const normalizedItems: CartItemInput[] = [];

  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== "object") {
      return { ok: false, status: 400, error: "Invalid cart item entry." };
    }

    const it = rawItem as CartItemInput;
    const rawQty = Number(it.quantity);
    if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 10) {
      return {
        ok: false,
        status: 400,
        error: `Quantity for "${it.name || "item"}" must be a whole number between 1 and 10.`,
      };
    }

    const cleanName = (it.name || "").toLowerCase().trim();
    const cleanId = (it.id || "").toLowerCase().trim();

    const matched = (dbMenuItems as MenuCatalogRow[]).find((m) => {
      const mId = (m.id || "").toLowerCase();
      const mSlug = (m.slug || "").toLowerCase();
      const mName = (m.name || "").toLowerCase().trim();
      const mDishTitle = (m.dish_title || "").toLowerCase().trim();

      return (
        mId === cleanId ||
        mSlug === cleanId ||
        mName === cleanName ||
        mDishTitle === cleanName ||
        (cleanName.length >= 4 && (mName.includes(cleanName) || cleanName.includes(mName))) ||
        (cleanName.length >= 4 && Boolean(mDishTitle) && (mDishTitle.includes(cleanName) || cleanName.includes(mDishTitle)))
      );
    });

    if (!matched) {
      return {
        ok: false,
        status: 400,
        error: `Dish "${it.name || it.id}" is not recognized or catalogued. Please select an available gourmet dish.`,
      };
    }

    const authoritativeUnitPrice = Number(matched.price);
    const sanitizedItem: CartItemInput = {
      ...it,
      price: authoritativeUnitPrice,
      quantity: rawQty,
    };

    normalizedItems.push(sanitizedItem);
    verifiedOrderItems.push({
      item: sanitizedItem,
      matchedDbItem: matched,
      unitPrice: authoritativeUnitPrice,
      qty: rawQty,
    });
  }

  let availableCoupons: PricingCouponRule[] = [];
  if (couponCode) {
    try {
      availableCoupons = await fetchSanityCouponsWithExpiry();
    } catch (err) {
      console.warn("Could not query dynamic coupons for server pricing:", err);
    }
  }

  const normalizedOrderType =
    typeof orderType === "string" && orderType.toLowerCase() === "pickup" ? "Pickup" : "Delivery";

  const pricing = calculateBill({
    items: normalizedItems,
    couponCode,
    orderType: normalizedOrderType,
    tipAmount: Number(tipAmount) || 0,
    availableCoupons,
  });

  return {
    ok: true,
    verifiedOrderItems,
    pricing,
    dbMenuItems: dbMenuItems as MenuCatalogRow[],
  };
}
