import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-ink">This product isn't available</h1>
      <p className="mt-2 text-ink-soft">It may have sold out for good or been taken down.</p>
      <Link href="/" className="btn-primary mt-6">See all products</Link>
    </div>
  );
}
