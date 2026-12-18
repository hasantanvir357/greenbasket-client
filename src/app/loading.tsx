import Image from 'next/image';

export default function Loading() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4 bg-white px-4 text-[#0f1710]">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-[#dce8be] border-t-[#6CBD45] border-r-[#87F450]" />

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-olive-gradient shadow-sm">
          <Image src="/icon.svg" alt="GreenBasket Loading" width={30} height={30} unoptimized priority />
        </div>
      </div>

      <div className="text-center">
        <p className="text-sm font-extrabold text-[#0f1710]">Loading, please wait...</p>
        <p className="mt-0.5 text-xs text-[#0f1710]/65">Preparing fresh items for your basket</p>
      </div>
    </div>
  );
}
