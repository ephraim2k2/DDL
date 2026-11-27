import Image from "next/image";

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF8F3]"
    >
      <Image
        src="/images/ddl-logo.png"
        alt="Daughters of Divine Love"
        width={140}
        height={46}
        priority
        className="h-14 w-auto object-contain animate-pulse"
      />
    </div>
  );
}
