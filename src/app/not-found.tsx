import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#DCE3DC] bg-white p-8 text-center">
      <h2 className="font-display text-2xl font-bold text-[#16231B]">Page not found</h2>
      <p className="mt-2 text-sm text-[#526358]">
        We could not find that kitchen page or recipe.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-[#1F6E43] px-4 py-2 text-sm font-medium text-white hover:bg-[#175432]"
      >
        Back to Kitchen
      </Link>
    </div>
  );
}
