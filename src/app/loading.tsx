export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-28 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
        <div className="h-36 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
        <div className="h-36 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
      </div>
    </div>
  );
}
