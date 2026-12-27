import { useEffect, useMemo, useState } from "react";
import axiosInstance from "../../utils/axiosInstance";

const PAGE_SIZE = 5;

const statusStyles = {
  Active: "bg-green-100 text-green-700",
  Blocked: "bg-red-100 text-red-700",
};

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortKey, setSortKey] = useState("joined");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const loadCustomers = async () => {
      try {
        const response = await axiosInstance.get("/api/admin/customers", {
          signal: controller.signal,
        });
        const data = response.data?.data;
        if (!Array.isArray(data)) {
          throw new Error("Customer list could not be loaded.");
        }
        setCustomers(data);
        setError("");
      } catch (loadError) {
        if (!controller.signal.aborted) {
          console.error("Failed to fetch customers:", loadError);
          setError(
            loadError.response?.data?.message ||
              loadError.message ||
              "Failed to load customers."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadCustomers();
    return () => controller.abort();
  }, []);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleBlockToggle = async (customer) => {
    const isBlocked = !customer.isBlocked;
    if (
      isBlocked &&
      !window.confirm(`Block ${customer.name}'s account?`)
    ) {
      return;
    }

    setUpdatingId(String(customer.id));
    setError("");
    try {
      const response = await axiosInstance.patch(
        `/api/admin/customers/${customer.id}/status`,
        { isBlocked }
      );
      const updated = response.data?.data;
      if (typeof updated?.isBlocked !== "boolean") {
        throw new Error("Customer status was not updated.");
      }
      setCustomers((current) =>
        current.map((item) =>
          String(item.id) === String(customer.id)
            ? { ...item, isBlocked: updated.isBlocked }
            : item
        )
      );
      setSelectedCustomer((current) =>
        current && String(current.id) === String(customer.id)
          ? { ...current, isBlocked: updated.isBlocked }
          : current
      );
    } catch (updateError) {
      console.error("Failed to update customer status:", updateError);
      setError(
        updateError.response?.data?.message ||
          updateError.message ||
          "Failed to update customer status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return customers
      .filter((customer) => {
        const matchesSearch =
          !query ||
          [customer.name, customer.email, customer.phone, customer.city]
            .some((value) => String(value || "").toLowerCase().includes(query));
        const status = customer.isBlocked ? "Blocked" : "Active";
        return (
          matchesSearch &&
          (statusFilter === "All" || status === statusFilter)
        );
      })
      .sort((a, b) => {
        const left = a[sortKey] ?? "";
        const right = b[sortKey] ?? "";
        const comparison =
          typeof left === "number" && typeof right === "number"
            ? left - right
            : String(left).localeCompare(String(right));
        return sortDir === "asc" ? comparison : -comparison;
      });
  }, [customers, search, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const headers = [
    { key: "name", label: "Customer" },
    { key: "phone", label: "Phone" },
    { key: "city", label: "City" },
    { key: "orders", label: "Orders" },
    { key: "totalSpent", label: "Total Spent" },
    { key: "isBlocked", label: "Status" },
    { key: "joined", label: "Joined" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-4 md:flex-row md:items-center md:justify-between md:p-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">Customers</h2>
            <p className="text-sm text-gray-500">
              Total {filtered.length} customer{filtered.length !== 1 && "s"}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              placeholder="Search name, email, phone or city..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-72"
            />
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">#</th>
                {headers.map((header) => (
                  <th key={header.key} className="whitespace-nowrap px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort(header.key)}
                      className="font-semibold hover:text-blue-600"
                    >
                      {header.label}
                      {sortKey === header.key
                        ? sortDir === "asc"
                          ? " ▲"
                          : " ▼"
                        : ""}
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-gray-500">
                    Loading customers...
                  </td>
                </tr>
              ) : paginated.length > 0 ? (
                paginated.map((customer, index) => {
                  const status = customer.isBlocked ? "Blocked" : "Active";
                  return (
                    <tr key={customer.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-500">
                        {(currentPage - 1) * PAGE_SIZE + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                            {customer.name?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{customer.name}</p>
                            <p className="text-xs text-gray-500">{customer.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{customer.phone || "—"}</td>
                      <td className="px-4 py-3 text-gray-700">{customer.city || "—"}</td>
                      <td className="px-4 py-3 text-gray-700">{customer.orders}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        ৳{Number(customer.totalSpent || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}>
                          {status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {customer.joined
                          ? new Date(customer.joined).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(customer)}
                            className="rounded-md bg-blue-50 px-3 py-1 text-xs text-blue-600 hover:bg-blue-100"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBlockToggle(customer)}
                            disabled={updatingId === String(customer.id)}
                            className={`rounded-md px-3 py-1 text-xs disabled:opacity-50 ${
                              customer.isBlocked
                                ? "bg-green-50 text-green-700 hover:bg-green-100"
                                : "bg-red-50 text-red-600 hover:bg-red-100"
                            }`}
                          >
                            {updatingId === String(customer.id)
                              ? "Saving..."
                              : customer.isBlocked
                                ? "Unblock"
                                : "Block"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-gray-500">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 p-4 sm:flex-row">
          <p className="text-sm text-gray-500">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, index) => (
              <button
                type="button"
                key={index + 1}
                onClick={() => setPage(index + 1)}
                aria-current={currentPage === index + 1 ? "page" : undefined}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  currentPage === index + 1
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-300 hover:bg-gray-100"
                }`}
              >
                {index + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onClick={() => setSelectedCustomer(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-details-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <h2 id="customer-details-title" className="text-lg font-semibold text-gray-900">
                Customer details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
                className="text-xl text-gray-500 hover:text-gray-900"
              >
                ×
              </button>
            </div>
            <dl className="space-y-3 text-sm">
              {[
                ["Name", selectedCustomer.name],
                ["Email", selectedCustomer.email],
                ["Phone", selectedCustomer.phone || "—"],
                ["City", selectedCustomer.city || "—"],
                ["Orders", selectedCustomer.orders],
                ["Total spent", `৳${Number(selectedCustomer.totalSpent || 0).toLocaleString()}`],
                ["Status", selectedCustomer.isBlocked ? "Blocked" : "Active"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                  <dt className="text-gray-500">{label}</dt>
                  <dd className="break-all text-right font-medium text-gray-800">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
};

export default Customers;
