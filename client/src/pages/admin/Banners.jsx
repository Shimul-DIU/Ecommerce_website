import { useEffect, useState } from "react";
import { ImagePlus, Pencil, Trash2, X } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";

const initialForm = () => ({
  title: "",
  description: "",
  ctaText: "Shop now",
  ctaLink: "/products",
  isActive: true,
  sortOrder: "0",
  image: null,
});

export default function Banners() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBanners = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get("/api/admin/banners");
      setBanners(response.data?.data || []);
      setError("");
    } catch (loadError) {
      console.error("Failed to load banners:", loadError);
      setError(loadError.response?.data?.message || "Failed to load banners.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm());
    setPreview("");
  };

  const editBanner = (banner) => {
    setEditingId(banner._id);
    setForm({
      title: banner.title,
      description: banner.description || "",
      ctaText: banner.ctaText || "",
      ctaLink: banner.ctaLink || "/",
      isActive: banner.isActive,
      sortOrder: String(banner.sortOrder ?? 0),
      image: null,
    });
    setPreview(banner.image);
    setNotice("");
  };

  const updateField = (event) => {
    const { name, value, checked, type, files } = event.target;
    const nextValue =
      type === "checkbox" ? checked : type === "file" ? files?.[0] || null : value;
    setForm((current) => ({ ...current, [name]: nextValue }));
    if (type === "file" && files?.[0]) {
      setPreview(URL.createObjectURL(files[0]));
    }
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "image") {
        if (value) payload.append("image", value);
      } else {
        payload.append(key, String(value));
      }
    });

    try {
      if (editingId) {
        await axiosInstance.patch(`/api/admin/banners/${editingId}`, payload);
        setNotice("Banner updated.");
      } else {
        await axiosInstance.post("/api/admin/banners", payload);
        setNotice("Banner created.");
      }
      resetForm();
      await loadBanners();
    } catch (saveError) {
      console.error("Failed to save banner:", saveError);
      setError(saveError.response?.data?.message || "Failed to save banner.");
    } finally {
      setSaving(false);
    }
  };

  const removeBanner = async (banner) => {
    if (!window.confirm(`Delete banner "${banner.title}"?`)) return;
    setError("");
    try {
      await axiosInstance.delete(`/api/admin/banners/${banner._id}`);
      setBanners((current) => current.filter((item) => item._id !== banner._id));
      if (editingId === banner._id) resetForm();
      setNotice("Banner deleted.");
    } catch (deleteError) {
      console.error("Failed to delete banner:", deleteError);
      setError(deleteError.response?.data?.message || "Failed to delete banner.");
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B08946]">Store promotions</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#16241F]">Hero banners</h1>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</p>}

      <form onSubmit={submitForm} className="space-y-4 rounded-2xl border border-[#E4DDCE] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[#16241F]">{editingId ? "Edit banner" : "Create banner"}</h2>
          {editingId && <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-sm text-slate-500"><X size={15} /> Cancel edit</button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Title
            <input name="title" value={form.title} onChange={updateField} required maxLength={120} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">CTA text
            <input name="ctaText" value={form.ctaText} onChange={updateField} maxLength={40} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">CTA link
            <input name="ctaLink" value={form.ctaLink} onChange={updateField} required maxLength={500} placeholder="/products or https://..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Display order
            <input name="sortOrder" type="number" min="0" step="1" value={form.sortOrder} onChange={updateField} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Description
            <textarea name="description" value={form.description} onChange={updateField} maxLength={400} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Image (max 5 MB, JPG/PNG/WebP)
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={updateField} required={!editingId} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 file:mr-3 file:rounded-md file:border-0 file:bg-[#FAF6EF] file:px-3 file:py-1.5" />
          </label>
        </div>
        {preview && <img src={preview} alt="Banner preview" className="h-36 w-full rounded-xl object-cover sm:w-72" />}
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input name="isActive" type="checkbox" checked={form.isActive} onChange={updateField} className="accent-[#B08946]" /> Active
        </label>
        <button disabled={saving} className="flex items-center gap-2 rounded-lg bg-[#16241F] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          {editingId ? <Pencil size={15} /> : <ImagePlus size={16} />}
          {saving ? "Saving..." : editingId ? "Save changes" : "Create banner"}
        </button>
      </form>

      {loading ? <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">Loading banners...</p> : banners.length === 0 ? (
        <p className="rounded-xl border border-[#E4DDCE] bg-white p-8 text-center text-sm text-slate-500">No banners created yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((banner) => (
            <article key={banner._id} className="overflow-hidden rounded-2xl border border-[#E4DDCE] bg-white shadow-sm">
              <img src={banner.image} alt="" className="h-44 w-full object-cover" />
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="font-bold text-[#16241F]">{banner.title}</h2><p className="mt-1 text-xs text-slate-500">Order {banner.sortOrder}</p></div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${banner.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}`}>{banner.isActive ? "Active" : "Inactive"}</span>
                </div>
                <p className="line-clamp-2 text-sm text-slate-600">{banner.description}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => editBanner(banner)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"><Pencil size={14} /> Edit</button>
                  <button type="button" onClick={() => removeBanner(banner)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
