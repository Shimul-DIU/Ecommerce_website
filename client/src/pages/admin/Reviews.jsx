import { useEffect, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadReviews = async () => {
      try {
        const response = await axiosInstance.get("/api/admin/reviews", {
          signal: controller.signal,
        });
        const data = response.data?.reviews;
        if (!Array.isArray(data)) {
          throw new Error("Review list could not be loaded.");
        }
        setReviews(data);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          console.error("Failed to load admin reviews:", loadError);
          setError(
            loadError.response?.data?.message ||
              loadError.message ||
              "Failed to load reviews."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadReviews();
    return () => controller.abort();
  }, []);

  const handleDelete = async (review) => {
    if (!window.confirm("Delete this product review?")) return;

    setDeletingId(String(review._id));
    setError("");
    try {
      await axiosInstance.delete(`/api/admin/reviews/${review._id}`);
      setReviews((current) =>
        current.filter((item) => String(item._id) !== String(review._id))
      );
    } catch (deleteError) {
      console.error("Failed to delete review:", deleteError);
      setError(
        deleteError.response?.data?.message || "Failed to delete review."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B08946]">
          Store feedback
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#16241F]">
          Product Reviews
        </h1>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E4DDCE] bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No reviews yet.</p>
        ) : (
          <ul className="divide-y divide-[#E4DDCE]">
            {reviews.map((review) => (
              <li
                key={review._id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 gap-4">
                  {review.product?.image ? (
                    <img
                      src={review.product.image}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-100" />
                  )}
                  <div className="min-w-0">
                    <h2 className="font-semibold text-[#16241F]">
                      {review.product?.name || "Deleted product"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {review.user?.fullname || "Deleted customer"} ·{" "}
                      {review.user?.email || ""}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-amber-600">
                      <Star size={15} fill="currentColor" />
                      {review.rating} / 5
                      <span className="ml-2 font-normal text-slate-400">
                        {review.createdAt
                          ? new Date(review.createdAt).toLocaleDateString()
                          : ""}
                      </span>
                    </p>
                    <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700">
                      {review.comment}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(review)}
                  disabled={deletingId === String(review._id)}
                  aria-label={`Delete review for ${review.product?.name || "product"}`}
                  className="inline-flex items-center justify-center gap-2 self-end rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 sm:self-start"
                >
                  <Trash2 size={15} />
                  {deletingId === String(review._id) ? "Deleting..." : "Delete"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
