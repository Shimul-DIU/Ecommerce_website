import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";

const emptyForm = () => {
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + 1);
  return {
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "0",
    usageLimit: "100",
    expiresAt: new Date(
      expiry.getTime() - expiry.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16),
    isActive: true,
  };
};

const dateTimeValue = (value) =>
  value
    ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)
    : "";

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get("/api/admin/coupons");
      setCoupons(response.data?.data || []);
      setError("");
    } catch (loadError) {
      console.error("Failed to load coupons:", loadError);
      setError(loadError.response?.data?.message || "Failed to load coupons.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm());
  };

  const editCoupon = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minOrderAmount: String(coupon.minOrderAmount),
      usageLimit: String(coupon.usageLimit),
      expiresAt: dateTimeValue(coupon.expiresAt),
      isActive: coupon.isActive,
    });
    setNotice("");
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount),
      usageLimit: Number(form.usageLimit),
      expiresAt: new Date(form.expiresAt).toISOString(),
    };
    try {
      if (editingId) {
        await axiosInstance.patch(`/api/admin/coupons/${editingId}`, payload);
        setNotice("Coupon updated.");
      } else {
        await axiosInstance.post("/api/admin/coupons", payload);
        setNotice("Coupon created.");
      }
      resetForm();
      await loadCoupons();
    } catch (saveError) {
      console.error("Failed to save coupon:", saveError);
      setError(saveError.response?.data?.message || "Failed to save coupon.");
    } finally {
      setSaving(false);
    }
  };

  const removeCoupon = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    setError("");
    try {
      await axiosInstance.delete(`/api/admin/coupons/${coupon._id}`);
      setCoupons((current) => current.filter((item) => item._id !== coupon._id));
      if (editingId === coupon._id) resetForm();
      setNotice("Coupon deleted.");
    } catch (deleteError) {
      console.error("Failed to delete coupon:", deleteError);
      setError(deleteError.response?.data?.message || "Failed to delete coupon.");
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B08946]">
          Store promotions
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#16241F]">Coupons</h1>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</p>}

      <form onSubmit={submitForm} className="space-y-4 rounded-2xl border border-[#E4DDCE] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[#16241F]">{editingId ? "Edit coupon" : "Create coupon"}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-sm text-slate-500">
              <X size={15} /> Cancel edit
            </button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            Coupon code
            <input name="code" value={form.code} onChange={updateField} required minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 uppercase" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Discount type
            <select name="discountType" value={form.discountType} onChange={updateField} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              <option value="percentage">Percentage</option>
              <option value="fixed_amount">Fixed amount (৳)</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Discount value
            <input name="discountValue" type="number" min="0.01" max={form.discountType === "percentage" ? 100 : undefined} step="0.01" value={form.discountValue} onChange={updateField} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Minimum order (৳)
            <input name="minOrderAmount" type="number" min="0" step="0.01" value={form.minOrderAmount} onChange={updateField} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Total usage limit
            <input name="usageLimit" type="number" min="1" step="1" value={form.usageLimit} onChange={updateField} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Expires at
            <input name="expiresAt" type="datetime-local" value={form.expiresAt} onChange={updateField} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input name="isActive" type="checkbox" checked={form.isActive} onChange={updateField} className="accent-[#B08946]" />
          Active
        </label>
        <button disabled={saving} className="flex items-center gap-2 rounded-lg bg-[#16241F] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          {editingId ? <Pencil size={15} /> : <Plus size={16} />}
          {saving ? "Saving..." : editingId ? "Save changes" : "Create coupon"}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-[#E4DDCE] bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No coupons created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#FAF6EF] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Minimum</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDCE]">
                {coupons.map((coupon) => (
                  <tr key={coupon._id}>
                    <td className="px-4 py-3 font-bold text-[#16241F]">{coupon.code}</td>
                    <td className="px-4 py-3">{coupon.discountType === "percentage" ? `${coupon.discountValue}%` : `৳${coupon.discountValue}`}</td>
                    <td className="px-4 py-3">৳{coupon.minOrderAmount}</td>
                    <td className="px-4 py-3">{coupon.usageCount} / {coupon.usageLimit}</td>
                    <td className="px-4 py-3">{new Date(coupon.expiresAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${coupon.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}`}>
                        {coupon.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => editCoupon(coupon)} aria-label={`Edit ${coupon.code}`} className="rounded-md border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><Pencil size={15} /></button>
                        <button type="button" onClick={() => removeCoupon(coupon)} aria-label={`Delete ${coupon.code}`} className="rounded-md border border-red-200 p-2 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
