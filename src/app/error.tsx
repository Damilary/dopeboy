"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 md:px-8 py-24 text-center bg-white">
      <div className="max-w-2xl w-full mx-auto flex flex-col items-center">
        <div aria-hidden="true" className="w-20 h-20 mb-10 flex items-center justify-center border-2 border-neutral-900 bg-neutral-50 relative overflow-hidden">
          <div className="absolute w-full h-[2px] bg-neutral-900 top-1/2 -translate-y-1/2 rotate-45" />
          <div className="absolute w-full h-[2px] bg-neutral-900 top-1/2 -translate-y-1/2 -rotate-45" />
        </div>

        <h1 className="text-3xl md:text-4xl font-bold tracking-tight uppercase mb-6 text-neutral-900">
          System Interruption
        </h1>

        <p className="text-sm md:text-base text-neutral-500 max-w-md mx-auto mb-12 leading-relaxed">
          An unexpected error interrupted this page. Refresh the view or return to the homepage.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-sm">
          <button
            onClick={() => reset()}
            className="flex-1 bg-neutral-900 text-white px-8 py-4 text-[12px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="flex-1 bg-white border border-neutral-900 text-neutral-900 px-8 py-4 text-[12px] font-bold uppercase tracking-widest hover:bg-neutral-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
