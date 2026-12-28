"use client";

export default function NewsletterForm() {
  return (
    <form
      className="flex gap-0 w-full max-w-sm min-w-0 mx-auto"
      aria-label="Newsletter signup unavailable"
    >
      <input
        type="email"
        name="email"
        disabled
        placeholder="Your email address"
        className="email-input-field flex-1 min-w-0 bg-white/10 border border-white/20 text-white placeholder:text-white/40 px-3.5 sm:px-4 py-3 text-base sm:text-sm min-h-[48px] outline-none disabled:cursor-not-allowed"
      />
      <button
        type="button"
        disabled
        className="shrink-0 bg-white/70 text-black/60 px-4 sm:px-5 py-3 min-h-[48px] text-[10px] sm:text-xs font-bold uppercase tracking-wider whitespace-nowrap disabled:cursor-not-allowed"
      >
        Coming soon
      </button>
    </form>
  );
}
