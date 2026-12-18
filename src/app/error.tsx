'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
      <h2 className="font-display text-2xl font-bold text-red-900">Something went wrong</h2>
      <p className="mt-2 text-sm text-red-700">{error.message || 'An unexpected error occurred.'}</p>
      <button
        onClick={reset}
        className="mt-4 rounded-lg bg-[#1F6E43] px-4 py-2 text-sm font-medium text-white hover:bg-[#175432]"
      >
        Try again
      </button>
    </div>
  );
}
