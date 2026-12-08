"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import {
  deleteUserAddressAction,
  saveUserAddressAction,
  setDefaultUserAddressAction,
  type UserAddressRecord,
} from "@/actions/addresses";
import { cn } from "@/lib/utils";

const LABEL_OPTIONS = ["Home", "Work", "Other"] as const;

interface AccountAddressesClientProps {
  initialAddresses: UserAddressRecord[];
  defaultFullName?: string;
  defaultPhone?: string;
}

export function AccountAddressesClient({
  initialAddresses,
  defaultFullName = "",
  defaultPhone = "",
}: AccountAddressesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [addresses, setAddresses] =
    useState<UserAddressRecord[]>(initialAddresses);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserAddressRecord | null>(null);

  const [label, setLabel] = useState<string>("Home");
  const [fullName, setFullName] = useState(defaultFullName);
  const [phone, setPhone] = useState(defaultPhone);
  const [addressLine1, setAddressLine1] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  function openAddModal() {
    setEditing(null);
    setLabel("Home");
    setFullName(defaultFullName);
    setPhone(defaultPhone);
    setAddressLine1("");
    setLandmark("");
    setCity("");
    setDistrict("");
    setStateName("");
    setPostalCode("");
    setIsDefault(addresses.length === 0);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(addr: UserAddressRecord) {
    setEditing(addr);
    setLabel(addr.label || "Home");
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setAddressLine1(addr.address_line1);
    setLandmark(addr.landmark ?? "");
    setCity(addr.city);
    setDistrict(addr.district);
    setStateName(addr.state);
    setPostalCode(addr.postal_code);
    setIsDefault(addr.is_default);
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    startTransition(async () => {
      const res = await saveUserAddressAction({
        id: editing?.id,
        label,
        fullName,
        phone,
        addressLine1,
        landmark,
        city,
        district,
        state: stateName,
        postalCode,
        isDefault,
      });

      if (!res.success) {
        const firstFieldMsg = res.error.fieldErrors
          ? Object.values(res.error.fieldErrors).flat()[0]
          : null;
        setFormError(firstFieldMsg || res.error.message);
        return;
      }

      const saved = res.data.address;
      setAddresses((prev) => {
        const base = saved.is_default
          ? prev.map((a) => ({ ...a, is_default: false }))
          : [...prev];
        const idx = base.findIndex((a) => a.id === saved.id);
        if (idx >= 0) {
          base[idx] = saved;
          return base;
        }
        return [saved, ...base];
      });
      setModalOpen(false);
      setFeedback(
        editing ? "Address updated successfully." : "Address saved successfully."
      );
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteUserAddressAction(id);
      if (!res.success) {
        setFeedback(res.error.message);
        return;
      }
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      setFeedback("Address removed.");
      router.refresh();
    });
  }

  function handleSetDefault(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await setDefaultUserAddressAction(id);
      if (!res.success) {
        setFeedback(res.error.message);
        return;
      }
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, is_default: a.id === id }))
      );
      setFeedback("Default shipping address updated.");
      router.refresh();
    });
  }

  return (
    <section className="rounded-[12px] bg-ivory p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-chocolate">
            <MapPin className="h-4 w-4" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="font-serif text-2xl text-foreground leading-none">
              Saved Addresses
            </h2>
            <p className="mt-1 text-[11px] text-muted">
              Select these addresses directly during checkout
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-chocolate px-3.5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Address</span>
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          className="mb-4 rounded-[6px] bg-white px-3.5 py-2 text-xs font-medium text-chocolate ring-1 ring-taupe/30"
        >
          {feedback}
        </p>
      )}

      {addresses.length === 0 ? (
        <div className="rounded-[8px] bg-white p-8 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-chocolate">
            <MapPin className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <p className="font-serif text-lg text-foreground">
            No saved addresses yet
          </p>
          <p className="text-xs text-muted max-w-xs mx-auto">
            Add your home or office shipping address to speed up checkout.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New Address</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={cn(
                "rounded-[8px] bg-white p-4 flex flex-col justify-between gap-3",
                addr.is_default
                  ? "ring-2 ring-chocolate/70"
                  : "ring-1 ring-taupe/30"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground">
                      {addr.label}
                    </span>
                    {addr.is_default && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-chocolate px-2 py-0.5 text-[10px] font-medium text-cream-light">
                        <Check className="h-2.5 w-2.5" />
                        Default
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm font-medium text-foreground">
                  {addr.full_name}
                </p>
                <p className="text-xs text-muted leading-relaxed">
                  {addr.address_line1}
                  {addr.landmark ? `, ${addr.landmark}` : ""}
                  <br />
                  {addr.city}, {addr.district}, {addr.state} — {addr.postal_code}
                </p>
                <p className="text-xs text-foreground/80">Phone: {addr.phone}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                {!addr.is_default ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSetDefault(addr.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-chocolate hover:text-espresso disabled:opacity-50 cursor-pointer"
                  >
                    <Star className="h-3 w-3" />
                    <span>Set Default</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-muted">Primary address</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => openEditModal(addr)}
                    aria-label={`Edit ${addr.label} address`}
                    className="inline-flex items-center gap-1 rounded-[5px] bg-ivory px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-beige transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(addr.id)}
                    aria-label={`Delete ${addr.label} address`}
                    className="inline-flex items-center justify-center rounded-[5px] bg-ivory p-1.5 text-[#8A2C2C] hover:bg-[#F6EAE7] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit Address" : "Add New Address"}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setModalOpen(false);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[12px] bg-ivory p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                  Shipping Address
                </p>
                <h3 className="mt-0.5 font-serif text-2xl text-foreground">
                  {editing ? "Edit Address" : "Add New Address"}
                </h3>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setModalOpen(false)}
                aria-label="Close address dialog"
                className="rounded-full p-1.5 text-muted hover:bg-beige hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Label Selector */}
              <div>
                <span className="block text-xs font-medium text-foreground mb-1.5">
                  Address Type
                </span>
                <div className="flex flex-wrap gap-2">
                  {LABEL_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setLabel(opt)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        label === opt
                          ? "bg-chocolate text-cream-light"
                          : "bg-white text-foreground ring-1 ring-taupe/40 hover:ring-chocolate/60"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Street Address / House No. *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="Enter street address"
                  className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Landmark (optional)
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Enter nearby landmark"
                  className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter city"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    District *
                  </label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Enter district"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Enter state"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={postalCode}
                    onChange={(e) =>
                      setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Enter 6-digit PIN code"
                    className="w-full rounded-[6px] bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-chocolate rounded"
                />
                <span>Set as default shipping address</span>
              </label>

              {formError && (
                <p className="text-xs text-[#8A2C2C]" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setModalOpen(false)}
                  className="rounded-[6px] bg-white px-4 py-2 text-xs font-medium text-foreground ring-1 ring-taupe/40 hover:bg-beige transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-[6px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
                >
                  {isPending
                    ? "Saving..."
                    : editing
                      ? "Update Address"
                      : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

