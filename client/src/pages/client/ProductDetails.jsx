import { useEffect, useState, useContext } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Heart, Minus, Plus, ShoppingCart } from "lucide-react";
import { CountContext } from "../../context/CountContext";
import axiosInstance from "../../utils/axiosInstance";
import getProductPricing from "../../utils/getProductPricing";
import { useTranslation } from "../../utils/translations";

export default function ProductDetails() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { cart, wishlist, toggleCart, toggleWishlist } =
    useContext(CountContext);
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadProduct = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await axiosInstance.get(
          `/api/products/${productId}`,
          { signal: controller.signal }
        );
        setProduct(response.data?.data || null);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError.response?.data?.message || "Could not load this product."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadProduct();
    return () => controller.abort();
  }, [productId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid animate-pulse gap-8 md:grid-cols-2">
          <div className="aspect-square rounded-2xl bg-slate-200" />
          <div className="space-y-4 py-8">
            <div className="h-5 w-1/3 rounded bg-slate-200" />
            <div className="h-9 w-3/4 rounded bg-slate-200" />
            <div className="h-6 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p role="alert" className="mb-6 text-rose-600">
          {t(error || "Product not found")}
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-full bg-[#16241F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} />
          {t("Back to products")}
        </Link>
      </main>
    );
  }

  const { price, originalPrice, discountPercent } = getProductPricing(product);
  const stock = Math.max(0, Number(product.stock) || 0);
  const isInCart = cart.includes(String(product._id));
  const isWished = wishlist.includes(String(product._id));

  const buyNow = () => {
    navigate("/checkout", {
      state: { items: [{ ...product, quantity }] },
    });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <Link
        to="/products"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#B08946]"
      >
        <ArrowLeft size={16} />
        {t("Back to products")}
      </Link>

      <div className="grid gap-8 rounded-3xl border border-[#E4DDCE] bg-white p-4 shadow-sm sm:p-6 md:grid-cols-2 md:gap-12">
        <div className="overflow-hidden rounded-2xl bg-[#FAF6EF]">
          <img
            src={product.image || "/images/placeholder.jpg"}
            alt={product.name}
            className="aspect-square w-full object-cover"
          />
        </div>

        <div className="flex flex-col py-2 md:py-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B08946]">
            {t(product.category)}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-[#16241F] sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-[#16241F]">
              ৳{price.toLocaleString()}
            </span>
            {originalPrice > price && (
              <span className="text-base text-slate-400 line-through">
                ৳{originalPrice.toLocaleString()}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600">
                {discountPercent}% {t("off")}
              </span>
            )}
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
            {product.description || t("No description available.")}
          </p>

          <p className={`mt-5 text-sm font-semibold ${stock > 0 ? "text-emerald-700" : "text-rose-600"}`}>
            {stock > 0
              ? `${t("In stock")}: ${stock}`
              : t("Out of stock")}
          </p>

          {notice && (
            <p role="status" className="mt-4 text-sm font-medium text-emerald-700">
              {t(notice)}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex h-11 items-center rounded-full border border-[#E4DDCE]">
              <button
                type="button"
                aria-label={t("Decrease quantity")}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                className="px-3 text-slate-600 disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <span className="min-w-8 text-center text-sm font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                aria-label={t("Increase quantity")}
                onClick={() =>
                  setQuantity((value) => Math.min(stock, value + 1))
                }
                disabled={quantity >= stock}
                className="px-3 text-slate-600 disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isInCart) toggleCart(String(product._id));
                setNotice(isInCart ? "Already in your cart." : "Added to cart.");
              }}
              disabled={stock === 0}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#16241F] px-5 text-sm font-bold text-white hover:bg-[#263a33] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={17} />
              {isInCart ? t("Added to cart") : t("Add to cart")}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(String(product._id))}
              aria-label={isWished ? t("Remove from wishlist") : t("Add to wishlist")}
              className={`flex h-11 w-11 items-center justify-center rounded-full border ${
                isWished
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-[#E4DDCE] text-[#16241F]"
              }`}
            >
              <Heart size={18} fill={isWished ? "currentColor" : "none"} />
            </button>
          </div>

          <button
            type="button"
            onClick={buyNow}
            disabled={stock === 0}
            className="mt-3 h-11 rounded-full bg-[#B08946] px-5 text-sm font-bold text-[#16241F] hover:bg-[#C49A52] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("Buy now")}
          </button>
        </div>
      </div>
    </main>
  );
}
