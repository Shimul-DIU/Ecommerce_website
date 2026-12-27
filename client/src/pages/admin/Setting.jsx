import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axiosInstance";

export default function Setting() {
  const { admin } = useAuth();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const sendPasswordReset = async () => {
    if (!admin?.email || sending) return;

    setSending(true);
    setMessage("");
    setError("");
    try {
      const response = await axiosInstance.post(
        "/api/auth/admin/forgot-password",
        { email: admin.email }
      );
      setMessage(response.data?.message || "Password reset link sent.");
    } catch (requestError) {
      console.error("Failed to request admin password reset:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Could not send the password reset link."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B08946]">
          System
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#16241F]">
          Account Settings
        </h1>
      </header>

      <div className="rounded-2xl border border-[#E4DDCE] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-bold text-[#16241F]">Admin account</h2>
        <dl className="mt-4 divide-y divide-slate-100">
          <div className="flex justify-between gap-4 py-3 text-sm">
            <dt className="text-slate-500">Email</dt>
            <dd className="break-all font-medium text-slate-800">
              {admin?.email || "Unavailable"}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3 text-sm">
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium capitalize text-slate-800">
              {admin?.role || "admin"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-2xl border border-[#E4DDCE] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-bold text-[#16241F]">Password & security</h2>
        <p className="mt-2 text-sm text-slate-600">
          Send a time-limited password reset link to your admin email address.
        </p>
        <button
          type="button"
          onClick={sendPasswordReset}
          disabled={!admin?.email || sending}
          className="mt-4 rounded-full bg-[#16241F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#263a33] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send password reset link"}
        </button>
        {message && <p role="status" className="mt-3 text-sm text-emerald-700">{message}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </section>
  );
}
