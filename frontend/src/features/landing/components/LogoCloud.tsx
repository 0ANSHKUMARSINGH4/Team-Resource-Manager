import React from 'react'

const LOGOS = [
  { name: 'Acme Systems', symbol: '▲ ACME' },
  { name: 'LinearTech', symbol: '◈ LINEAR' },
  { name: 'CloudScale', symbol: '☁ CLOUDSCALE' },
  { name: 'NextGen AI', symbol: '❖ NEXTGEN' },
  { name: 'DataPulse', symbol: '● DATAPULSE' },
  { name: 'Vercel Partner', symbol: '▲ VERCEL' },
]

const MARQUEE_LOGOS = [...LOGOS, ...LOGOS]

export const LogoCloud: React.FC = () => {

  return (
    <section className="py-12 border-y border-gray-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-8">
          Trusted by operations and engineering teams at modern enterprises
        </p>

        <div className="relative overflow-hidden py-2">
          {/* Soft gradient edge masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-white dark:from-slate-900 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-white dark:from-slate-900 to-transparent z-10" />

          <div className="flex w-max animate-marquee gap-12 items-center opacity-75 dark:opacity-65">
            {MARQUEE_LOGOS.map((logo, idx) => (
              <div
                key={`${logo.name}-${idx}`}
                className="flex items-center justify-center font-black tracking-wider text-sm sm:text-base text-gray-700 dark:text-slate-300 hover:text-primary dark:hover:text-indigo-400 hover:scale-110 transition-all cursor-default px-4"
              >
                {logo.symbol}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
