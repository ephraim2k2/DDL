"use client";

import { useState } from "react";
import { MISSION_COUNTRIES } from "@/data/ddlData";
import type { AdminRegion } from "./adminMockData";
import { Globe2, Save } from "lucide-react";

interface RegionsManagerViewProps {
  regions: AdminRegion[];
  onSaveRegions: (updated: AdminRegion[]) => void;
}

export function RegionsManagerView({
  regions,
  onSaveRegions,
}: RegionsManagerViewProps) {
  const [drafts, setDrafts] = useState<AdminRegion[]>(regions);

  const handleFieldChange = (
    idx: number,
    field: keyof AdminRegion,
    value: string | number
  ) => {
    setDrafts((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            12 Congregational Regions &amp; Communities
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            Update provincial addresses, contacts, and phone numbers for the
            public directory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSaveRegions(drafts)}
          className="inline-flex items-center gap-2 rounded-md bg-[#2DB5E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B9ED0]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Save Directory Changes</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {drafts.map((region, idx) => (
          <div
            key={region.name}
            className="rounded-lg border border-[#DCE3EC] bg-[#FFFFFF] p-5 space-y-3"
          >
            <div className="flex items-baseline justify-between border-b border-[#DCE3EC] pb-2.5">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                  {region.name}
                </h3>
                <p className="text-xs text-[#475569]">{region.headquarters}</p>
              </div>
              <span className="rounded-md border border-[#DCE3EC] bg-[#F4F7FA] px-2.5 py-0.5 text-xs font-medium text-[#2DB5E8] tabular-nums">
                {region.communityCount} Communities
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label
                  htmlFor={`reg-addr-${idx}`}
                  className="block font-medium text-[#475569] mb-1"
                >
                  Provincial Address
                </label>
                <input
                  id={`reg-addr-${idx}`}
                  type="text"
                  value={region.address}
                  onChange={(e) =>
                    handleFieldChange(idx, "address", e.target.value)
                  }
                  className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor={`reg-contact-${idx}`}
                    className="block font-medium text-[#475569] mb-1"
                  >
                    Provincial Contact
                  </label>
                  <input
                    id={`reg-contact-${idx}`}
                    type="text"
                    value={region.provincialContact}
                    onChange={(e) =>
                      handleFieldChange(
                        idx,
                        "provincialContact",
                        e.target.value
                      )
                    }
                    className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`reg-phone-${idx}`}
                    className="block font-medium text-[#475569] mb-1"
                  >
                    Phone Number
                  </label>
                  <input
                    id={`reg-phone-${idx}`}
                    type="text"
                    value={region.phone}
                    onChange={(e) =>
                      handleFieldChange(idx, "phone", e.target.value)
                    }
                    className="w-full rounded-md border border-[#DCE3EC] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#2DB5E8] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Mission Countries Reference */}
      <div className="rounded-lg border border-[#DCE3EC] bg-[#F4F7FA] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#2DB5E8]">
          <Globe2 className="h-4 w-4 text-[#2DB5E8]" aria-hidden="true" />
          <span>Active Countries of Mission (15 Nations)</span>
        </div>
        <p className="mt-2 text-xs sm:text-sm text-[#475569]">
          {MISSION_COUNTRIES.join(" • ")}
        </p>
      </div>
    </div>
  );
}
