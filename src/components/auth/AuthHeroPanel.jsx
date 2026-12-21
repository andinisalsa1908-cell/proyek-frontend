import { Link } from "react-router-dom";

export default function AuthHeroPanel({ eyebrow, title, subtitle, points = [] }) {
  return (
    <div className="relative hidden overflow-hidden bg-[#244275] text-white lg:flex lg:flex-col lg:justify-between">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-28 -top-20 h-[420px] w-[420px] rounded-full bg-[#1a325a]/70" />
        <div className="absolute -right-16 -top-10 h-[260px] w-[260px] rounded-full bg-[#1a325a]/60" />
        <div className="absolute -bottom-36 -right-20 h-[480px] w-[480px] rounded-full bg-[#1a325a]/70" />
        <div className="absolute left-[16%] top-[22%] h-32 w-32 rounded-full border border-white/10" />
        <div className="absolute bottom-[20%] right-[16%] h-44 w-44 rounded-full border border-[#f3e03b]/10" />
        <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,0.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.45)_1px,transparent_1px)] [background-size:72px_72px]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#18345f]/70 to-transparent" />
      </div>

      <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-12">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="text-3xl font-black italic tracking-tight text-white">
              Summit<span className="text-[#f3e03b]">Go</span>
            </span>
          </Link>

          <p className="mt-10 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3e03b]">
            <span className="h-px w-8 bg-[#f3e03b]/80" />
            {eyebrow}
          </p>

          <h2 className="mt-5 max-w-md text-4xl font-black leading-[1.05] tracking-tight text-white xl:text-5xl">
            {title}
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-200/90">
            {subtitle}
          </p>
        </div>

        <div className="space-y-5">
          {points.length > 0 && (
            <div className="max-w-sm space-y-4 rounded-3xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-md">
              {points.map((point, idx) => {
                const Icon = point.icon;
                return (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e03b]/15 text-[#f3e03b] ring-1 ring-[#f3e03b]/20">
                      {Icon ? <Icon size={17} /> : <span className="h-2 w-2 rounded-full bg-[#f3e03b]" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{point.title}</p>
                      {point.desc && (
                        <p className="mt-0.5 text-xs leading-relaxed text-blue-100/85">{point.desc}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-blue-100/60">© {new Date().getFullYear()} SummitGo</p>
        </div>
      </div>
    </div>
  );
}
