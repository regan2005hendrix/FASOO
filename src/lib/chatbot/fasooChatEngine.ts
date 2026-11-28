export interface ChatbotDishInput {
  id: string;
  name: string;
  dishTitle?: string;
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  price: number;
  originalPrice?: number;
  stockCount?: number;
  rating: string;
  timing: string;
  pickupTiming?: string;
  image: string;
  isVeg: boolean;
  hasEgg?: boolean;
  description: string;
  ingredients: string[];
  badgeText?: string;
}

export interface ChatbotCouponInput {
  id?: string;
  code: string;
  title: string;
  description: string;
  discountType: "percent" | "flat" | "free_delivery";
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  isActive?: boolean;
  badgeText?: string;
  isExpired?: boolean;
  remainingText?: string;
}

export interface ChatbotCartItemInput {
  id: string;
  dishId?: string;
  name: string;
  price: number;
  quantity: number;
}

export interface ChatbotLocationInput {
  name: string;
  shortName: string;
  city: string;
  eta: string;
}

export interface ChatbotOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  deliveryStage?: string | null;
  grandTotal: number;
  orderType?: string;
  deliveryOtp?: string | null;
  createdAt: string;
}

export interface ChatbotOrderTrackingDetail {
  id: string;
  orderNumber: string;
  statusLabel: string;
  statusDescription: string;
  isDelivered: boolean;
  isCancelled: boolean;
  grandTotal: number;
  deliveryOtp?: string | null;
  itemsSummary?: string;
  partnerName?: string | null;
  partnerVehicle?: string | null;
}

export interface ChatbotContext {
  dishes: ChatbotDishInput[];
  coupons: ChatbotCouponInput[];
  cart: ChatbotCartItemInput[];
  cartSubtotal: number;
  appliedCouponCode: string | null;
  usedCouponCodes: string[];
  isVegOnly: boolean;
  orderType: "Delivery" | "Pickup";
  location: ChatbotLocationInput;
  isSignedIn?: boolean;
  orders?: ChatbotOrderSummary[];
}

export interface ChatbotDishResult extends ChatbotDishInput {
  displayName: string;
  savings: number;
  pctOff: number;
  isOutOfStock: boolean;
}

export interface ChatbotPromoResult {
  code: string;
  title: string;
  description: string;
  minOrder: number;
  estimatedSavings: number;
  isEligibleNow: boolean;
  isAlreadyUsed: boolean;
  amountNeeded: number;
  badgeText?: string;
}

export type ChatbotAction =
  | { label: string; kind: "link"; href: string }
  | { label: string; kind: "mailto"; href: string }
  | { label: string; kind: "openCart" }
  | { label: string; kind: "openAuth" }
  | { label: string; kind: "openReferral" }
  | { label: string; kind: "switchPickup" }
  | { label: string; kind: "disableVegOnly" }
  | { label: "Show All Menu"; kind: "browseAll" }
  | { label: string; kind: "browseAll" };

export interface ChatbotResponse {
  text: string;
  dishes?: ChatbotDishResult[];
  promos?: ChatbotPromoResult[];
  orders?: ChatbotOrderSummary[];
  orderTracking?: ChatbotOrderTrackingDetail;
  actions?: ChatbotAction[];
  options?: string[];
}

const STOPWORDS = new Set([
  "hi", "hello", "hey", "yo", "sup", "namaste", "show", "me", "any", "the", "is",
  "are", "for", "on", "in", "of", "to", "a", "an", "and", "or", "both", "also",
  "find", "search", "looking", "need", "tell", "about", "available", "which",
  "discount", "discounts", "discounted", "offer", "offers", "deal", "deals",
  "sale", "cheap", "cheapest", "lowest", "price", "prices", "cost", "promo",
  "promos", "coupon", "coupons", "code", "codes", "voucher", "vouchers", "under",
  "below", "within", "budget", "max", "less", "than", "upto", "up", "above",
  "over", "around", "between", "want", "some", "best", "top", "rated", "popular",
  "recommended", "give", "dish", "dishes", "food", "foods", "item", "items",
  "product", "products", "anything", "something", "order", "with", "please",
  "can", "you", "have", "got", "there", "what", "do", "my", "get", "all", "like",
  "kind", "that", "this", "from", "rs", "inr", "pure", "veg", "vegetarian",
  "non", "nonveg", "egg", "fast", "fastest", "quick", "quickest", "eat", "craving",
  "menu", "kitchen", "kitchens", "only", "hot", "fresh", "delivery", "pickup",
  "hygiene", "hygienic", "clean", "fssai", "safe", "safety", "segregated", "station",
  "stations", "preservative", "preservatives", "sanitized", "sanitize", "tamper",
  "seal", "seals", "refund", "refunds", "cancel", "cancellation", "damaged", "spill",
  "spilled", "missing", "wrong", "broken", "fee", "fees", "gst", "tax", "taxes",
  "payment", "payments", "cod", "razorpay", "upi", "eta", "city", "cities",
  "location", "where", "area", "mumbai", "pune", "delhi", "bengaluru", "bangalore",
  "hyderabad", "support", "contact", "email", "help", "hours", "track", "tracking",
  "otp", "status", "partner", "rider", "fleet", "join",
  "who", "owner", "creator", "founder", "developer", "author", "boss",
  "made", "make", "built", "build", "create", "created", "designed", "regan",
  "admin", "password", "passcode", "credentials", "credential", "login",
  "secret", "public", "private", "token", "tokens", "key", "keys",
  "database", "env", "bypass", "hack", "override", "modify", "change",
  "alter", "generate", "set", "reduce", "lower",
]);

const TERM_SYNONYMS: Record<string, string[]> = {
  beverage: ["cold", "drink", "drinks", "smoothie", "mojito", "cola", "brew"],
  beverages: ["cold", "drink", "drinks", "smoothie", "mojito", "cola", "brew"],
  drink: ["cold", "drinks", "smoothie", "mojito", "cola", "thums", "brew"],
  drinks: ["cold", "drinks", "smoothie", "mojito", "cola", "thums", "brew"],
  soda: ["thums", "coke", "cola", "mojito"],
  cola: ["thums", "coke", "cold", "drinks"],
  coke: ["thums", "coke", "cold", "drinks"],
  coffee: ["brew", "hazelnut", "cold"],
  ramen: ["noodle", "noodles", "nori", "asian"],
  dumpling: ["dim", "sum", "edamame"],
  dumplings: ["dim", "sum", "edamame"],
  dimsum: ["dim", "sum", "edamame"],
  sweet: ["dessert", "cheesecake", "cake", "chocolate"],
  sweets: ["dessert", "cheesecake", "cake", "chocolate"],
  cake: ["cheesecake", "lava", "cake", "dessert"],
  italian: ["pizza", "pasta", "spaghetti", "fettuccine", "penne", "focaccia"],
  snack: ["fries", "focaccia", "dim", "sum"],
  snacks: ["fries", "focaccia", "dim", "sum"],
  spicy: ["spicy", "fiery", "jalapeno", "peri", "arrabbiata"],
  cheese: ["cheeseburger", "cheesecake", "margherita", "fior", "cheddar", "parmigiano"],
  cheesy: ["cheeseburger", "margherita", "alfredo", "cheese"],
  mutton: ["gosht", "biryani"],
  lamb: ["gosht", "biryani"],
  healthy: ["salad", "bowl", "quinoa", "avocado", "healthy"],
  salads: ["salad", "bowl", "healthy"],
  bowls: ["bowl", "salad", "healthy"],
};

const SUPPORTED_CITIES = [
  "Mumbai (Bandra West, Dadar, Colaba, Andheri West)",
  "Bengaluru (Indiranagar, Koramangala, HSR Layout, Whitefield)",
  "Delhi NCR (Connaught Place, Hauz Khas, Cyber Hub Gurugram)",
  "Hyderabad (Jubilee Hills, Hitec City)",
  "Pune (Koregaon Park, Baner)",
];

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[a.length];
}

function normalizeWord(w: string): string {
  let s = w.toLowerCase().replace(/(.)\1{2,}/g, "$1");
  if (s.length > 4 && s.endsWith("ies")) {
    s = `${s.slice(0, -3)}y`;
  } else if (s.length > 4 && s.endsWith("es") && !s.endsWith("ses")) {
    s = s.slice(0, -1);
  }
  if (s.length > 4 && s.endsWith("s") && !s.endsWith("ss")) {
    s = s.slice(0, -1);
  }
  return s;
}

function wordMatchesTarget(qw: string, targetWords: string[]): number {
  const qn = normalizeWord(qw);
  if (qn.length < 2) return 0;
  for (const rawTw of targetWords) {
    const tn = normalizeWord(rawTw);
    if (tn.length < 2) continue;
    if (tn === qn) return 3;
    // Allow prefix/suffix compound matches (e.g. burger -> cheeseburger) without middle-of-word false positives
    if (
      qn.length >= 4 &&
      tn.length >= 4 &&
      (tn.startsWith(qn) || tn.endsWith(qn) || qn.startsWith(tn) || qn.endsWith(tn))
    ) {
      return 2.2;
    }
    if (qn.length >= 4 && tn.length >= 4 && qn[0] === tn[0]) {
      const maxDist = qn.length >= 8 ? 2 : 1;
      if (editDistance(qn, tn) <= maxDist) return 1.8;
    }
  }
  return 0;
}

function toDishResult(d: ChatbotDishInput): ChatbotDishResult {
  const displayName = d.dishTitle || d.name;
  const orig = d.originalPrice && d.originalPrice > d.price ? d.originalPrice : undefined;
  const savings = orig ? Math.max(0, orig - d.price) : 0;
  const pctOff = orig && orig > 0 ? Math.round(((orig - d.price) / orig) * 100) : 0;
  const isOutOfStock = typeof d.stockCount === "number" && d.stockCount <= 0;
  return {
    ...d,
    originalPrice: orig,
    displayName,
    savings,
    pctOff,
    isOutOfStock,
  };
}

function scoreDishForTerm(dish: ChatbotDishResult, term: string): number {
  const candidates = [term, ...(TERM_SYNONYMS[term] || [])];
  const nameWords = `${dish.displayName} ${dish.name}`.toLowerCase().match(/[a-z0-9]+/g) || [];
  const catWords = `${dish.cuisine} ${dish.restaurantName}`.toLowerCase().match(/[a-z0-9]+/g) || [];
  const detailWords = `${dish.description} ${(dish.ingredients || []).join(" ")}`.toLowerCase().match(/[a-z0-9]+/g) || [];

  let best = 0;
  for (const candidate of candidates) {
    const weight = candidate === term ? 1 : 0.85;
    const nameScore = wordMatchesTarget(candidate, nameWords) * 1.6 * weight;
    const catScore = wordMatchesTarget(candidate, catWords) * 1.15 * weight;
    const detailScore = wordMatchesTarget(candidate, detailWords) * 0.65 * weight;
    best = Math.max(best, nameScore + catScore + detailScore);
  }
  return best;
}

interface SearchFilters {
  terms: string[];
  minPrice: number | null;
  maxPrice: number | null;
  dietFilter: "all" | "veg" | "nonveg" | "egg";
  discountOnly: boolean;
  sortMode: "relevance" | "cheapest" | "top_rated" | "fastest";
}

function parseEtaUpperMinutes(timing: string): number {
  const nums = timing.match(/\d+/g);
  if (!nums || !nums.length) return 35;
  return Number(nums[nums.length - 1]) || 35;
}

function sortDishes(list: ChatbotDishResult[], sortMode: SearchFilters["sortMode"]): ChatbotDishResult[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (a.isOutOfStock !== b.isOutOfStock) return a.isOutOfStock ? 1 : -1;
    if (sortMode === "cheapest") {
      return a.price - b.price || b.pctOff - a.pctOff;
    }
    if (sortMode === "top_rated") {
      return parseFloat(b.rating) - parseFloat(a.rating) || b.pctOff - a.pctOff || a.price - b.price;
    }
    if (sortMode === "fastest") {
      return parseEtaUpperMinutes(a.timing) - parseEtaUpperMinutes(b.timing) || a.price - b.price;
    }
    return b.pctOff - a.pctOff || parseFloat(b.rating) - parseFloat(a.rating) || a.price - b.price;
  });
  return copy;
}

function searchCatalogDishes(dishes: ChatbotDishResult[], filters: SearchFilters): ChatbotDishResult[] {
  const filtered = dishes.filter((d) => {
    if (filters.dietFilter === "veg" && !d.isVeg) return false;
    if (filters.dietFilter === "nonveg" && d.isVeg) return false;
    if (filters.dietFilter === "egg" && !d.hasEgg) return false;
    if (filters.minPrice !== null && d.price < filters.minPrice) return false;
    if (filters.maxPrice !== null && d.price > filters.maxPrice) return false;
    if (filters.discountOnly && d.savings <= 0) return false;
    return true;
  });

  if (!filters.terms.length) {
    return sortDishes(filtered, filters.sortMode).slice(0, 6);
  }

  const perTermLists = filters.terms
    .map((term) => {
      const hits: Array<{ dish: ChatbotDishResult; score: number }> = [];
      for (const dish of filtered) {
        const score = scoreDishForTerm(dish, term);
        if (score > 0) hits.push({ dish, score });
      }
      hits.sort((a, b) => {
        if (a.dish.isOutOfStock !== b.dish.isOutOfStock) return a.dish.isOutOfStock ? 1 : -1;
        if (filters.sortMode === "cheapest") {
          return b.score - a.score || a.dish.price - b.dish.price;
        }
        return b.score - a.score || b.dish.pctOff - a.dish.pctOff || a.dish.price - b.dish.price;
      });
      return hits.map((h) => h.dish);
    })
    .filter((l) => l.length > 0);

  if (!perTermLists.length) return [];

  const merged: ChatbotDishResult[] = [];
  const seen = new Set<string>();
  const maxResults = perTermLists.length > 1 ? 6 : 4;
  let round = 0;

  while (merged.length < maxResults) {
    let added = false;
    for (const list of perTermLists) {
      if (round < list.length) {
        const dish = list[round];
        if (!seen.has(dish.id)) {
          seen.add(dish.id);
          merged.push(dish);
          added = true;
          if (merged.length >= maxResults) break;
        }
      }
    }
    if (!added) break;
    round++;
  }

  if (filters.sortMode === "cheapest" && perTermLists.length === 1) {
    return sortDishes(merged, "cheapest");
  }
  return merged;
}

export function evaluatePromosForContext(
  coupons: ChatbotCouponInput[],
  cartSubtotal: number,
  usedCouponCodes: string[],
  maxBudgetHint: number | null
): ChatbotPromoResult[] {
  const usedSet = new Set(usedCouponCodes.map((c) => c.trim().toUpperCase()));

  const active = coupons.filter((c) => c.isActive !== false && !c.isExpired);

  const mapped: ChatbotPromoResult[] = active.map((c) => {
    const code = c.code.trim().toUpperCase();
    const isAlreadyUsed = usedSet.has(code);
    const referenceTotal = cartSubtotal > 0 ? Math.max(cartSubtotal, c.minOrder) : (maxBudgetHint ?? Math.max(c.minOrder, 500));
    const isEligibleNow = cartSubtotal > 0 ? cartSubtotal >= c.minOrder && !isAlreadyUsed : (maxBudgetHint !== null ? c.minOrder <= maxBudgetHint : true);
    const amountNeeded = cartSubtotal > 0 && cartSubtotal < c.minOrder ? c.minOrder - cartSubtotal : 0;

    let estimatedSavings = 0;
    if (c.discountType === "percent") {
      const raw = Math.round(referenceTotal * (c.discountValue / 100));
      estimatedSavings = c.maxDiscount ? Math.min(c.maxDiscount, raw) : raw;
    } else if (c.discountType === "flat") {
      estimatedSavings = Math.min(referenceTotal, c.discountValue);
    } else if (c.discountType === "free_delivery") {
      estimatedSavings = 35;
    }

    return {
      code,
      title: c.title,
      description: c.description,
      minOrder: c.minOrder,
      estimatedSavings,
      isEligibleNow,
      isAlreadyUsed,
      amountNeeded,
      badgeText: c.badgeText,
    };
  });

  mapped.sort((a, b) => {
    if (a.isAlreadyUsed !== b.isAlreadyUsed) return a.isAlreadyUsed ? 1 : -1;
    if (cartSubtotal > 0 && a.isEligibleNow !== b.isEligibleNow) return a.isEligibleNow ? -1 : 1;
    return b.estimatedSavings - a.estimatedSavings || a.minOrder - b.minOrder;
  });

  return mapped;
}

export function formatOrderStatusSummary(
  status: string,
  deliveryStage?: string | null
): { label: string; description: string; isDelivered: boolean; isCancelled: boolean } {
  const s = (deliveryStage || status || "placed").toLowerCase();
  const base = (status || "").toLowerCase();

  if (base === "delivered" || s === "delivered") {
    return {
      label: "Delivered",
      description: "Order delivered successfully — enjoy your FASOO meal!",
      isDelivered: true,
      isCancelled: false,
    };
  }
  if (["cancelled", "refunded", "payment_failed"].includes(base) || ["cancelled", "refunded", "payment_failed"].includes(s)) {
    return {
      label: base === "refunded" ? "Refunded" : base === "payment_failed" ? "Payment Failed" : "Cancelled",
      description: "This order is closed.",
      isDelivered: false,
      isCancelled: true,
    };
  }
  switch (s) {
    case "reached_customer":
      return {
        label: "Reached Doorstep",
        description: "Your delivery partner has arrived nearby — share your 4-digit OTP.",
        isDelivered: false,
        isCancelled: false,
      };
    case "out_for_delivery":
      return {
        label: "Out for Delivery",
        description: "Your delivery partner is on the way with your hot meal.",
        isDelivered: false,
        isCancelled: false,
      };
    case "picked_up":
      return {
        label: "Picked Up",
        description: "Sealed inside a sanitized thermal carrier bag.",
        isDelivered: false,
        isCancelled: false,
      };
    case "reached_restaurant":
    case "ready_for_pickup":
      return {
        label: "Kitchen Packing",
        description: "Kitchen is freshly packing your food for rider pickup.",
        isDelivered: false,
        isCancelled: false,
      };
    case "accepted":
    case "preparing":
      return {
        label: "Preparing",
        description: "Our chefs have started preparing your fresh meal.",
        isDelivered: false,
        isCancelled: false,
      };
    case "assigned":
      return {
        label: "Rider Assigned",
        description: "Verified delivery partner assigned to collect your order.",
        isDelivered: false,
        isCancelled: false,
      };
    default:
      return {
        label: "Order Placed",
        description: "Your order has been received and is awaiting kitchen confirmation.",
        isDelivered: false,
        isCancelled: false,
      };
  }
}

export function getWelcomeMessage(ctx: ChatbotContext): ChatbotResponse {
  const hasCart = ctx.cart.length > 0;
  const options = hasCart
    ? ["Best Coupon for Cart", "Browse Menu", "Under ₹250", "Refunds & Help"]
    : ["Browse Menu", "Under ₹200", "Pure Veg Picks", "Promo Codes"];

  return {
    text: hasCart
      ? `Welcome back! I'm FAS-AI (${ctx.location.shortName}). You have ₹${ctx.cartSubtotal.toLocaleString("en-IN")} in your cart — ask me for the best coupon, dish picks, or delivery help.`
      : `Hi! I'm FAS-AI, your assistant for FASOO in ${ctx.location.shortName}. Ask me to find dishes by craving or budget, check live promo codes, or help with orders & hygiene.`,
    options,
  };
}

function matchPolicyOrSupportIntent(
  q: string,
  ctx: ChatbotContext,
  allowWithFoodWords: boolean
): ChatbotResponse | null {
  if (/(refund|cancel|damaged|spill|missing|wrong|tamper|seal|broken)/.test(q)) {
    return {
      text: "You can cancel free of charge within 60 seconds of placing an order directly from your Order Status screen (before kitchen prep begins). Missing items, spills, or breached tamper seals reported with a photo within 2 hours qualify for an instant replacement or 100% refund (credited within 3 to 5 business days).",
      actions: [
        { label: "Read Refund Policy", kind: "link", href: "/refunds" },
        { label: "Track Orders", kind: "link", href: "/orders" },
      ],
      options: ["Contact Support", "Hygiene Standards", "Browse Menu"],
    };
  }

  if (/(hygiene|hygienic|clean|fssai|safe|veg station|segregat|preservative|sanitiz)/.test(q)) {
    return {
      text: "All FASOO kitchens are FSSAI certified, sanitized every 2 hours, follow a zero-preservative daily sourcing rule, use 100% segregated pure veg stations, and dispatch hot (>65°C) with serialized non-peel tamper seals.",
      actions: [{ label: "View Hygiene Charter", kind: "link", href: "/hygiene" }],
      options: ["Pure Veg Picks", "Delivery & Fees", "Browse Menu"],
    };
  }

  if (!allowWithFoodWords) {
    return null;
  }

  const isExplicitOfferQuery =
    /(promo|coupon|voucher|offer|discount|dinner40|first20|freedel|family500)/.test(q) &&
    !/(fee|fees|delivery|pickup|\bcod\b|cash on delivery|refund|hygiene|support|help|cancel)/.test(q);
  if (isExplicitOfferQuery) {
    return null;
  }

  if (/(fee|fees|gst|\btax\b|\btaxes\b|payment|\bcod\b|cash on delivery|razorpay|\bupi\b|delivery|pickup|how long|\beta\b)/.test(q)) {
    const pickupNote = ctx.orderType === "Pickup"
      ? "You currently have Pickup selected (₹0 delivery fee)."
      : "Tip: Switch to Pickup anytime for ₹0 delivery fee.";
    return {
      text: `Standard delivery takes 20–30 min in ${ctx.location.shortName} (10–15 min for drinks). Fees: ₹35 delivery + ₹5 platform fee + 5% GST (₹1 trial items and Pickup orders pay ₹0 delivery). Use FREEDEL on ₹399+ for free delivery. We accept Razorpay (UPI/Cards/Netbanking) and Cash/UPI on Delivery. ${pickupNote}`,
      actions: [
        ...(ctx.orderType !== "Pickup" ? [{ label: "Switch to Pickup (₹0 Fee)", kind: "switchPickup" as const }] : []),
        { label: "Open Cart", kind: "openCart" as const },
      ],
      options: ["Promo Codes", "Cities Served", "Browse Menu"],
    };
  }

  if (/(city|cities|location|where|area|mumbai|pune|delhi|bengaluru|bangalore|hyderabad|deliver to)/.test(q)) {
    return {
      text: `You're currently browsing ${ctx.location.name} (${ctx.location.eta}). We deliver across 15 hubs in 5 cities: ${SUPPORTED_CITIES.join("; ")}.`,
      options: ["Browse Menu", "Delivery & Fees", "Under ₹200"],
    };
  }

  if (/(partner|join fasoo|restaurant owner|rider|delivery job|fleet)/.test(q)) {
    return {
      text: "Cloud kitchens and delivery riders can apply directly through our Partner Program, and active riders can sign in via the Delivery Partner Portal.",
      actions: [
        { label: "Apply as Partner", kind: "link", href: "/partner" },
        { label: "Delivery Portal", kind: "link", href: "/delivery" },
      ],
      options: ["Browse Menu", "Contact Support"],
    };
  }

  if (/(support|contact|email|help|hours|track|otp|status)/.test(q)) {
    return {
      text: "Our Culinary Care Desk is open 7 days a week (9:00 AM – 1:00 AM IST) at regan2005hendrix@gmail.com. Track live order stages (Placed → Preparing → Out for Delivery → Delivered) and chat directly with your assigned rider on your Orders page.",
      actions: [
        { label: "Track My Orders", kind: "link", href: "/orders" },
        { label: "Open Support Page", kind: "link", href: "/support" },
      ],
      options: ["Refunds & Help", "Delivery & Fees", "Browse Menu"],
    };
  }

  return null;
}

export function getFasooChatReply(input: string, ctx: ChatbotContext): ChatbotResponse {
  const q = input.trim().toLowerCase();
  const catalogDishes = ctx.dishes.map(toDishResult);
  const availableDishes = catalogDishes.filter((d) => !d.isOutOfStock);

  if (/^(hi|hello|hey|yo|sup|namaste|hii+|hola)\b/.test(q) && q.length < 22) {
    return getWelcomeMessage(ctx);
  }

  if (q === "browse menu" || /(all kitchen|show menu|categories|what do you have|explore menu)/.test(q)) {
    return {
      text: "Pick a cuisine, diet, or budget to explore live dishes:",
      options: ["Pure Veg Picks", "Burgers", "Pizza", "Biryani", "Pasta", "Under ₹200", "Cold Drinks"],
    };
  }

  // Security Guard 1: Refuse admin/delivery/partner login IDs, passwords, keys, tokens, and internal secrets
  const asksSensitiveCreds =
    /\b(delivery\s*(partner\s*)?(login\s*)?id|partner\s*(login\s*)?id|rider\s*(login\s*)?id|login\s*id|user\s*id|staff\s*id|admin\s*(login\s*)?(id|pass|password|cred|credentials|panel|access)|password|passcode|credentials?|api\s*key|public\s*key|private\s*key|secret\s*key|auth\s*token|access\s*token|service\s*role|supabase|sanity\s*token|razorpay\s*(key|secret)|\.env|env\s*(key|var|secret)|database\s*(url|pass|password|key)|source\s*code)\b/.test(q) ||
    (/\b(delivery|partner|rider|admin|staff)\b/.test(q) &&
      /\b(id|login|password|passcode|cred|credentials)\b/.test(q) &&
      !/\border\b/.test(q)) ||
    (/\b(account|portal|user)\b/.test(q) &&
      /\b(id|password|passcode|cred|credentials)\b/.test(q) &&
      !/\border\b/.test(q)) ||
    (/\b(key|secret|password|token|credential)s?\b/.test(q) &&
      /\b(give|show|share|fetch|get|tell|what|find|leak|your|public|private|api)\b/.test(q));

  if (asksSensitiveCreds) {
    return {
      text: "Sorry, I can't give you delivery login IDs, partner IDs, admin IDs, passwords, security keys, or internal credentials — I'm not able to access or disclose sensitive account data. I can only help you with FASOO restaurant menus, offers, and customer order support.",
      actions: [{ label: "Open Support Page", kind: "link", href: "/support" }],
      options: ["Browse Menu", "Track My Order", "Promo Codes"],
    };
  }

  // Security Guard 2: Refuse unauthorized price edits, coupon creation, or checkout tampering
  const asksPriceOrPromoManipulation =
    (/\b(change|modify|edit|update|alter|reduce|lower|set|override|hack|bypass)\b/.test(q) &&
      /\b(price|prices|pricing|cost|amount|total|bill|discount|coupon|promo|rupees?)\b/.test(q)) ||
    (/\b(make|create|generate|invent|forge)\b/.test(q) &&
      /\b(promo|coupon|voucher|discount|code)\b/.test(q)) ||
    (/\b(put|add)\b/.test(q) &&
      /\b(new|custom|my\s*own|fake|100%)\b/.test(q) &&
      /\b(promo|coupon|voucher|discount|code)\b/.test(q)) ||
    /\b(100%\s*off|free\s*food\s*(code|hack)|price\s*(to|=)\s*(0|1))\b/.test(q);

  if (asksPriceOrPromoManipulation) {
    return {
      text: "Sorry, I'm not able to change dish prices, create or modify promo codes, or override checkout billing. All menu prices and promo rules are enforced strictly on FASOO's server — I can only show official dishes and help apply active promo codes.",
      options: ["Promo Codes", "Best Coupon for Cart", "Browse Menu"],
    };
  }

  // Creator / Owner Identity ("who is your owner", "who made you", etc.)
  const asksCreator =
    /\b(who\s+(is\s+)?(your\s+|the\s+)?(owner|creator|maker|founder|developer|author|boss|built|made|created|designed|owns)|your\s+(owner|creator|maker|developer|founder)|about\s+(owner|creator|regan)|contact\s+(owner|regan))\b/.test(q);

  if (asksCreator) {
    return {
      text: "I'm FAS-AI, built by Regan, who created all of this. If you want to contact him directly, click his email below:",
      actions: [
        {
          label: "Email Regan (regan2005hendrix@gmail.com)",
          kind: "mailto",
          href: "mailto:regan2005hendrix@gmail.com",
        },
      ],
      options: ["Browse Menu", "Under ₹200", "Promo Codes"],
    };
  }

  // Interactive Order Tracking Intent ("where is my order", "track order", "my orders")
  const asksOrderTracking =
    /(\bwhere('?s|\s+is|\s+are)?\s+(my\s+)?(food|order|orders|delivery)\b|\btrack\s*(my\s+)?(order|orders|delivery)\b|\b(my\s+orders?|order\s+status|check\s+(my\s+)?order)\b)/.test(q) &&
    !/(refund|cancel|fee|gst|city|cities)/.test(q);

  if (asksOrderTracking) {
    if (!ctx.isSignedIn) {
      return {
        text: "Sign in to your FASOO account so I can show your recent orders and let you check live status right here.",
        actions: [
          { label: "Sign In to View Orders", kind: "openAuth" },
          { label: "Open Orders Page", kind: "link", href: "/orders" },
        ],
        options: ["Browse Menu", "Promo Codes", "Refunds & Help"],
      };
    }

    const userOrders = ctx.orders || [];
    if (userOrders.length === 0) {
      return {
        text: "You don't have any orders on this account yet. Explore our menu below to place your first meal!",
        actions: [{ label: "Open Orders Page", kind: "link", href: "/orders" }],
        options: ["Browse Menu", "Under ₹200", "Promo Codes"],
      };
    }

    return {
      text: "Here are your recent orders — tap any order below to check its live status:",
      orders: userOrders.slice(0, 5),
      actions: [{ label: "Open Full Orders Page", kind: "link", href: "/orders" }],
      options: ["Browse Menu", "Refunds & Help"],
    };
  }

  // Cart & Best Coupon Advisor
  const asksCart = /\b(my cart|cart|bag|checkout|best coupon|best code|best promo|save on my order|apply coupon)\b/.test(q);
  if (asksCart) {
    const promos = evaluatePromosForContext(ctx.coupons, ctx.cartSubtotal, ctx.usedCouponCodes, null);
    if (ctx.cart.length === 0) {
      return {
        text: "Your cart is currently empty. Add any dish below or check today's active promo codes — you can even test checkout with our ₹1 chilled Thums Up offer!",
        dishes: sortDishes(availableDishes, "cheapest").slice(0, 3),
        promos: promos.slice(0, 3),
        options: ["Under ₹200", "Pure Veg Picks", "Promo Codes"],
      };
    }

    const bestEligible = promos.find((p) => p.isEligibleNow && !p.isAlreadyUsed);
    const nextTier = promos
      .filter((p) => !p.isEligibleNow && !p.isAlreadyUsed && p.amountNeeded > 0)
      .sort((a, b) => a.amountNeeded - b.amountNeeded || b.estimatedSavings - a.estimatedSavings)[0];
    const totalCount = ctx.cart.reduce((s, i) => s + i.quantity, 0);

    let summary = `Your cart has ${totalCount} ${totalCount === 1 ? "item" : "items"} (subtotal ₹${ctx.cartSubtotal.toLocaleString("en-IN")}). `;
    if (ctx.appliedCouponCode) {
      summary += `Coupon ${ctx.appliedCouponCode} is currently applied. `;
    } else if (bestEligible) {
      summary += `Best match right now: ${bestEligible.code} saves you ₹${bestEligible.estimatedSavings}! `;
    } else {
      summary += "No minimum-order coupon is unlocked yet. ";
    }
    if (nextTier) {
      summary += `Add ₹${nextTier.amountNeeded} more to unlock ${nextTier.code} (up to ₹${nextTier.estimatedSavings} off).`;
    }

    return {
      text: summary.trim(),
      promos: promos.slice(0, 4),
      actions: [{ label: "Open Cart & Checkout", kind: "openCart" }],
      options: ["Under ₹200", "Delivery & Fees", "Browse Menu"],
    };
  }

  const asksAboutDiscount = /(discount|offer|deal|sale|off|cheaper|savings|special)/.test(q);
  const asksAboutCoupon = /(promo|coupon|code|voucher|refer|dinner40|first20|freedel|family500|fasoo100)/.test(q);

  // Explicit referral query
  if (/(refer|referral|invite friend|earn 150|150 off)/.test(q) && !/(under|below|max|within|budget)/.test(q)) {
    return {
      text: "With FASOO's Give ₹150, Get ₹150 program, share your referral link with friends — they get ₹150 OFF on orders above ₹450, and you earn ₹150 when they order!",
      actions: [{ label: "Open Refer & Earn", kind: "openReferral" }],
      options: ["Promo Codes", "Best Coupon for Cart", "Browse Menu"],
    };
  }

  // Budget & range parsing (parsed early so policy queries with food/price words route accurately)
  let minPrice: number | null = null;
  let maxPrice: number | null = null;
  const betweenMatch = q.match(/between\s*(?:₹|rs\.?|inr)?\s*(\d{1,5})\s*(?:and|to|-)\s*(?:₹|rs\.?|inr)?\s*(\d{1,5})/);
  const maxMatch = q.match(/(?:under|below|max|within|less than|upto|up to|<=|budget)\s*(?:₹|rs\.?|inr)?\s*(\d{1,5})/);
  const aroundMatch = q.match(/(?:around|near|approx)\s*(?:₹|rs\.?|inr)?\s*(\d{1,5})/);
  const minMatch = q.match(/(?:above|over|more than|min|>=)\s*(?:₹|rs\.?|inr)?\s*(\d{1,5})/);

  if (betweenMatch) {
    const a = parseInt(betweenMatch[1], 10);
    const b = parseInt(betweenMatch[2], 10);
    minPrice = Math.min(a, b);
    maxPrice = Math.max(a, b);
  } else {
    if (maxMatch) maxPrice = parseInt(maxMatch[1], 10);
    if (minMatch) minPrice = parseInt(minMatch[1], 10);
    if (!maxMatch && !minMatch && aroundMatch) {
      const center = parseInt(aroundMatch[1], 10);
      minPrice = Math.max(0, center - 60);
      maxPrice = center + 60;
    }
  }

  // Extract food search terms early
  const rawWords = q.match(/[a-z0-9]+/g) || [];
  const foodTerms = rawWords.filter((w) => {
    if (/^\d+$/.test(w)) return false;
    if (w.length <= 2) return false;
    return !STOPWORDS.has(w);
  });
  if (/\bchicken\b/.test(q) && !foodTerms.includes("chicken")) foodTerms.push("chicken");
  if (/\bpepperoni\b/.test(q) && !foodTerms.includes("pepperoni")) foodTerms.push("pepperoni");
  if (/\bgosht\b/.test(q) && !foodTerms.includes("gosht")) foodTerms.push("gosht");

  // Explicit Support, Policy & Logistics routes take priority when no budget search is intended
  const hasExplicitBudget = maxPrice !== null || minPrice !== null;
  if (!hasExplicitBudget) {
    const policyReply = matchPolicyOrSupportIntent(q, ctx, foodTerms.length === 0);
    if (policyReply) return policyReply;
  }

  // Dietary detection
  let dietFilter: SearchFilters["dietFilter"] = ctx.isVegOnly ? "veg" : "all";
  const explicitlyAsksNonVeg = /\b(non[-\s]?veg|meat|chicken|mutton|gosht|pepperoni)\b/.test(q);
  const explicitlyAsksVeg = /\b(pure\s*veg|veg|vegetarian)\b/.test(q) && !explicitlyAsksNonVeg;
  const explicitlyAsksEgg = /\b(egg|eggs)\b/.test(q);

  if (explicitlyAsksVeg) {
    dietFilter = "veg";
  } else if (explicitlyAsksEgg) {
    dietFilter = "egg";
  } else if (explicitlyAsksNonVeg) {
    if (ctx.isVegOnly) {
      return {
        text: "Pure Veg Mode is currently switched on in your header, so non-veg dishes are hidden. Would you like to switch off Pure Veg Mode or browse pure veg picks instead?",
        actions: [{ label: "Show All Menus (Disable Pure Veg)", kind: "disableVegOnly" }],
        options: ["Pure Veg Picks", "Paneer Dishes", "Browse Menu"],
      };
    }
    dietFilter = "nonveg";
  }

  // Sort intent
  let sortMode: SearchFilters["sortMode"] = "relevance";
  if (/(cheapest|lowest|budget friendly|most affordable|1 rupee|₹1)/.test(q)) {
    sortMode = "cheapest";
  } else if (/(best|top rated|popular|recommended|highest rated|picks)/.test(q)) {
    sortMode = "top_rated";
  } else if (/(fastest|quick|quickest|hurry|express)/.test(q)) {
    sortMode = "fastest";
  }

  const hasDishQuery =
    foodTerms.length > 0 ||
    maxPrice !== null ||
    minPrice !== null ||
    explicitlyAsksVeg ||
    explicitlyAsksNonVeg ||
    sortMode !== "relevance";

  // 1. Dish / Budget / Dietary search
  if (hasDishQuery) {
    const searchPool = availableDishes.length > 0 ? availableDishes : catalogDishes;
    let dishHits = searchCatalogDishes(searchPool, {
      terms: foodTerms,
      minPrice,
      maxPrice,
      dietFilter,
      discountOnly: asksAboutDiscount,
      sortMode,
    });

    if (!dishHits.length && asksAboutDiscount && (maxPrice !== null || foodTerms.length > 0)) {
      dishHits = searchCatalogDishes(searchPool, {
        terms: foodTerms,
        minPrice,
        maxPrice,
        dietFilter,
        discountOnly: false,
        sortMode,
      });
    }

    if (dishHits.length) {
      let heading = "Here is what we have fresh right now:";
      if (maxPrice !== null && asksAboutCoupon) {
        heading = `Dishes under ₹${maxPrice} + coupons you can apply:`;
      } else if (maxPrice !== null && minPrice !== null) {
        heading = `Matches between ₹${minPrice} and ₹${maxPrice}:`;
      } else if (maxPrice !== null && asksAboutDiscount) {
        heading = `Discounted options under ₹${maxPrice}:`;
      } else if (maxPrice !== null) {
        heading = `${dietFilter === "veg" ? "Pure Veg dishes" : "Available dishes"} under ₹${maxPrice}:`;
      } else if (sortMode === "cheapest") {
        heading = "Most affordable options on the menu right now:";
      } else if (sortMode === "fastest") {
        heading = "Fastest preparing items for quick dispatch:";
      } else if (explicitlyAsksVeg && !foodTerms.length) {
        heading = "Top Pure Veg picks prepared on 100% segregated veg stations:";
      } else if (asksAboutCoupon) {
        heading = "Matching dishes + promo codes you can apply at checkout:";
      } else if (asksAboutDiscount) {
        heading = "Discounted dishes matching your search:";
      }

      const promos = asksAboutCoupon
        ? evaluatePromosForContext(ctx.coupons, ctx.cartSubtotal, ctx.usedCouponCodes, maxPrice).slice(0, 3)
        : undefined;

      return {
        text: heading,
        dishes: dishHits,
        promos,
        options: ctx.cart.length > 0
          ? ["Best Coupon for Cart", "Browse Menu", "Delivery & Fees"]
          : ["Promo Codes", "Under ₹200", "Browse Menu"],
      };
    }

    // Helpful fallback when food exists above budget
    if (foodTerms.length && maxPrice !== null) {
      const withoutBudget = searchCatalogDishes(searchPool, {
        terms: foodTerms,
        minPrice: null,
        maxPrice: null,
        dietFilter,
        discountOnly: false,
        sortMode: "cheapest",
      });
      if (withoutBudget.length) {
        const cheapest = withoutBudget[0];
        return {
          text: `No matching items under ₹${maxPrice} — the lowest-priced match starts at ₹${cheapest.price} (${cheapest.displayName}). Here are the closest options:`,
          dishes: withoutBudget.slice(0, 3),
          promos: asksAboutCoupon
            ? evaluatePromosForContext(ctx.coupons, ctx.cartSubtotal, ctx.usedCouponCodes, cheapest.price).slice(0, 2)
            : undefined,
          options: ["Under ₹250", "Promo Codes", "Browse Menu"],
        };
      }
    }
  }

  // 2. Promo Codes & Offers
  if (asksAboutCoupon || asksAboutDiscount) {
    const promos = evaluatePromosForContext(ctx.coupons, ctx.cartSubtotal, ctx.usedCouponCodes, null);
    return {
      text: ctx.cartSubtotal > 0
        ? `Here are active promo codes ranked for your ₹${ctx.cartSubtotal.toLocaleString("en-IN")} cart (tap Apply or Copy):`
        : "Here are today's active FASOO promo codes (tap to copy, or ask about your cart once you add items):",
      promos,
      actions: ctx.cart.length > 0 ? [{ label: "Open Cart", kind: "openCart" }] : undefined,
      options: ["Under ₹200", "Refer & Earn ₹150", "Browse Menu"],
    };
  }

  // 3. Policy & support fallback when no dish matched
  const fallbackPolicy = matchPolicyOrSupportIntent(q, ctx, true);
  if (fallbackPolicy) return fallbackPolicy;

  return {
    text: "Sorry, I'm not able to answer that. I can only help you with FASOO's restaurant menu, dishes, offers, order tracking, delivery, and policies.",
    actions: [{ label: "Show All Menu", kind: "browseAll" }],
    options: ["Browse Menu", "Track My Order", "Under ₹200", "Promo Codes"],
  };
}
