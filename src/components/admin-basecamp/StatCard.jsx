import React from "react";

const StatCard = ({ title, value, hint, icon: Icon, accent = false }) => {
  return (
    <div className="bg-white border border-[#dbe8f7] rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-gray-500">
          {title}
        </p>

        {Icon ? (
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              accent
                ? "bg-amber-100 text-amber-600"
                : "bg-[#24426d]/10 text-[#24426d]"
            }`}
          >
            <Icon size={18} />
          </span>
        ) : null}
      </div>

      <p className="text-3xl font-bold text-[#24426d] mt-2">
        {value ?? 0}
      </p>

      {hint ? (
        <p
          className={`text-xs mt-2 ${
            accent ? "text-amber-600 font-semibold" : "text-gray-400"
          }`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export default StatCard;
