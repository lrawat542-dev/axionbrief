export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Seamless radial top ambient wash — zero horizontal seam at any scroll position */}
      <div
        className="h-full w-full dark:hidden"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 90% 42% at 50% -6%, rgba(79,70,229,0.045), transparent 70%)',
        }}
      />
      <div
        className="hidden h-full w-full dark:block"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 85% 44% at 50% -6%, rgba(99,102,241,0.14), transparent 72%)',
        }}
      />
    </div>
  );
}
