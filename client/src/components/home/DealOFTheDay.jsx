import { useState, useEffect, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faShoppingCart,
  faBolt,
  faFire,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import axiosInstance from "../../utils/axiosInstance"; // path নিজের মতো ঠিক করো
import { CountContext } from "../../context/CountContext"; // path নিজের মতো ঠিক করো
import { useTranslation } from "../../utils/translations";
import getProductPricing from "../../utils/getProductPricing";

// ============================================================
// IMAGE URL
// ============================================================
const getImageUrl = (img) => {
  if (!img) return "";
  if (img.startsWith("http")) return img; // Cloudinary বা full URL

  const base = (axiosInstance.defaults.baseURL || "")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");

  const path = img.replace(/\\/g, "/");
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
};

// ============================================================
// COUNTDOWN HOOK
// ============================================================
function useCountdown(endsAt) {
  const [timeLeft, setTimeLeft] = useState(Math.max(endsAt - Date.now(), 0));

  useEffect(() => {
    const tick = () => setTimeLeft(Math.max(endsAt - Date.now(), 0));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((timeLeft / (1000 * 60)) % 60);
  const seconds = Math.floor((timeLeft / 1000) % 60);

  return { days, hours, minutes, seconds, expired: timeLeft <= 0 };
}

// ============================================================
// TIME BOX
// ============================================================
function TimeBox({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <div className="w-11 h-12 sm:w-14 sm:h-16 rounded-xl bg-white border border-[#D5E0E9] flex items-center justify-center text-lg sm:text-2xl font-bold text-black tabular-nums shadow-sm">
        {String(value).padStart(2, "0")}
      </div>
      <span className="mt-1.5 text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-black/70">
        {label}
      </span>
    </div>
  );
}

const Colon = () => (
  <span className="pb-5 text-lg sm:text-2xl font-bold text-black/50 animate-pulse">
    :
  </span>
);

// ============================================================
// DEAL CARD
// ============================================================
function DealCard({ deal }) {
  const { t } = useTranslation();
  const { name, description, price, oldPrice, sold = 0, stock = 0 } = deal;
  const image = getImageUrl(deal.image);

  const navigate = useNavigate();
  const { cart, toggleCart } = useContext(CountContext);

  const { days, hours, minutes, seconds, expired } = useCountdown(
    new Date(deal.dealEndsAt).getTime()
  );

  const total = sold + stock;
  const soldPercent = total > 0 ? Math.min((sold / total) * 100, 100) : 0;
  const outOfStock = stock <= 0;
  const unavailable = expired || outOfStock;
  const inCart = cart.includes(deal._id);

  const { discountPercent, savingsAmount: savings } =
    getProductPricing(deal);
  const hasDiscount = discountPercent > 0;

  // Add to cart বাটন: না থাকলে যোগ হবে, থাকলে remove হবে
  const handleToggleCart = () => {
    if (!inCart && unavailable) return;
    toggleCart(deal._id);
  };

  // ছবি বা Buy Now ক্লিক: cart এ না থাকলে যোগ করে checkout এ product সহ নিয়ে যাবে
  const handleBuyNow = () => {
    if (unavailable) return;
    if (!inCart) toggleCart(deal._id);

    navigate("/checkout", {
      state: {
        product: {
          _id: deal._id,
          name,
          price,
          originalPrice: oldPrice, // Checkout এ এই নামে পড়া হয়
          stock,
          image,
          quantity: 1,
        },
      },
    });
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-[#D5E0E9] shadow-lg flex flex-col sm:flex-row transition-shadow duration-300 hover:shadow-2xl">
      <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#1D4568]/5" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 w-56 h-56 rounded-full bg-[#1D4568]/5" />

      {/* ============ IMAGE PANEL ============ */}
      <div
        onClick={handleBuyNow}
        className={`relative sm:w-[40%] lg:w-[36%] shrink-0 aspect-[4/3] sm:aspect-auto sm:min-h-[320px] bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#F8FAFC_55%,#E2E8F0_100%)] flex items-center justify-center p-5 sm:p-8 ${
          unavailable ? "cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {/* ছবির পেছনে হালকা রিং */}
        <div className="absolute w-3/4 aspect-square rounded-full border border-dashed border-[#1D4568]/20" />

        <img
          src={image}
          alt={name}
          className={`relative z-10 max-h-full max-w-full object-contain drop-shadow-xl transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-2 ${
            unavailable ? "grayscale opacity-70" : ""
          }`}
        />

        {/* Discount ব্যাজ (গোল সিল) */}
        {discountPercent > 0 && (
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#EFF4F8] text-black flex flex-col items-center justify-center rotate-[-10deg] shadow-lg ring-4 ring-white">
            <span className="text-base sm:text-lg font-extrabold leading-none">
              {discountPercent}%
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold tracking-widest">
              {t("OFF")}
            </span>
          </div>
        )}

        {/* Ended ওভারলে */}
        {unavailable && (
          <div className="absolute inset-0 z-20 bg-white/85 flex items-center justify-center">
            <span className="rotate-[-8deg] border-2 border-[#1D4568]/60 text-black text-sm sm:text-base font-extrabold uppercase tracking-[0.2em] px-4 py-1.5 rounded-md">
              {expired ? t("Deal Ended") : t("Sold Out")}
            </span>
          </div>
        )}
      </div>

      {/* ============ CONTENT ============ */}
      <div className="relative z-10 flex-1 min-w-0 p-4 sm:p-7 flex flex-col justify-between gap-4 sm:gap-5">
        <div>
          {/* Tag */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF4F8] border border-[#D5E0E9] text-black text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] px-3 py-1">
            <FontAwesomeIcon icon={faBolt} className="text-[10px]" />
            {t("Flash Deal")}
          </span>

          <h3 className="mt-3 text-lg sm:text-2xl md:text-3xl font-semibold text-black leading-snug line-clamp-2">
            {name}
          </h3>

          {description && (
            <p className="hidden sm:block mt-2 text-sm md:text-base text-black/70 leading-relaxed line-clamp-2">
              {description}
            </p>
          )}

          {/* Price */}
          <div className="mt-3 sm:mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="text-3xl sm:text-5xl font-extrabold text-black leading-none">
              ৳{price}
            </span>
            {hasDiscount && (
              <span className="text-sm sm:text-lg text-black/40 line-through pb-0.5">
                ৳{oldPrice}
              </span>
            )}
            {savings > 0 && (
              <span className="mb-0.5 text-[11px] sm:text-xs font-bold text-black bg-[#EFF4F8] border border-[#D5E0E9] px-2 py-0.5 rounded-full">
                Save ৳{savings}
              </span>
            )}
          </div>

          {/* Stock progress */}
          <div className="mt-4 sm:mt-5">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
              <span className="flex items-center gap-1.5 text-black/70">
                <FontAwesomeIcon
                  icon={faFire}
                  className="text-[#1D4568] text-xs"
                />
                <b className="text-black">{Math.round(soldPercent)}%</b>{" "}
                sold
              </span>
              <span className="text-black/60">
                মাত্র <b className="text-black">{stock}</b> টি বাকি
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EFF4F8] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1D4568] to-[#4B6B88] transition-all duration-500"
                style={{ width: `${soldPercent}%` }}
              />
            </div>
          </div>

          {/* Countdown */}
          <div className="mt-4 sm:mt-5">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-black/60 mb-2">
              {expired ? t("Deal ended") : t("Offer ends in")}
            </p>

            {!expired && (
              <div className="flex items-start gap-1.5 sm:gap-2.5">
                <TimeBox value={days} label={t("Days")} />
                <Colon />
                <TimeBox value={hours} label={t("Hrs")} />
                <Colon />
                <TimeBox value={minutes} label={t("Min")} />
                <Colon />
                <TimeBox value={seconds} label={t("Sec")} />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <button
            onClick={handleBuyNow}
            disabled={unavailable}
            className="flex-1 sm:flex-none sm:min-w-[160px] flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-xl bg-[#EFF4F8] hover:bg-[#E2E8F0] border border-[#D5E0E9] active:scale-[0.98] text-black text-sm sm:text-base font-bold shadow-md transition disabled:bg-[#D5E0E9] disabled:text-black/40 disabled:cursor-not-allowed"
          >
            <span>{t("Buy Now")}</span>
            <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
          </button>

          <button
            onClick={handleToggleCart}
            disabled={!inCart && unavailable}
            className={`flex-1 sm:flex-none sm:min-w-[170px] flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-xl border text-sm sm:text-base font-semibold active:scale-[0.98] transition disabled:opacity-40 disabled:cursor-not-allowed ${
              inCart
                ? "bg-[#EFF4F8] text-black border-[#D5E0E9]"
                : "bg-white text-black border-[#D5E0E9] hover:bg-[#F8FAFC] hover:border-[#1D4568]/40"
            }`}
          >
            <FontAwesomeIcon icon={faShoppingCart} className="text-xs sm:text-sm" />
            {inCart
              ? t("Remove from cart")
              : unavailable
                ? t("Out of stock")
                : t("Add to cart")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// DEAL OF THE DAY (dynamic)
// ============================================================
const DealOfTheDay = () => {
  const { t } = useTranslation();
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const fetchDeals = async () => {
      try {
        const res = await axiosInstance.get("/api/products/deals");
        const list = res.data?.data;
        if (!Array.isArray(list)) {
          throw new Error("Deal list could not be loaded.");
        }
        setDeals(list);
      } catch (err) {
        console.error("Deals load error:", err);
        setHasError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDeals();
  }, []);

  if (loading) return null;

  return (
    <section className="w-full py-6 px-3 sm:py-10 sm:px-6">
      <div className="w-full mx-auto rounded-3xl border border-[#D5E0E9] bg-[#F8FAFC] p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sm:mb-8">
          <div className="flex items-center gap-3">
            <span className="hidden sm:block h-8 w-1 rounded-full bg-[#1D4568]" />
            <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-black">
              {t("Deal of the Day")}
            </h2>
            {deals.length > 0 && (
              <span className="flex items-center gap-1.5 bg-[#EFF4F8] border border-[#D5E0E9] text-black text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#1D4568] opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1D4568]" />
                </span>
                {t("Live")}
              </span>
            )}
          </div>

          {deals.length > 0 && (
            <span className="text-sm sm:text-base text-black/60">
              {deals.length} {t("deals")}
            </span>
          )}
        </div>

        {hasError ? (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-white px-5 py-6 text-center text-sm text-red-700"
          >
            {t("Deals could not be loaded right now.")}
          </p>
        ) : deals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D5E0E9] bg-white px-5 py-8 text-center">
            <p className="text-sm text-black/75">
              {t("No active deals right now. Check out our other offers.")}
            </p>
            <Link
              to="/offers"
              className="mt-4 inline-flex rounded-full border border-[#D5E0E9] bg-[#EFF4F8] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#E2E8F0]"
            >
              {t("View Offers")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {deals.map((deal) => (
              <DealCard key={deal._id} deal={deal} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default DealOfTheDay;