import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-12 text-center sm:py-20">
      <Image
        src="/images/emblem.jpg"
        alt=""
        width={110}
        height={110}
        className="animate-drift rounded-full opacity-90 outline outline-1 outline-gold-leaf/40"
      />
      <p className="eyebrow mt-6">404</p>
      <h1 className="mt-3 font-headline text-4xl font-bold tracking-tight">This shelf is empty</h1>
      <p className="mt-3 font-body text-faded">
        The page you were looking for isn&apos;t in the library. The librarian is checking the
        returns cart.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/" className="btn-primary">Go home</Link>
        <Link href="/atlas" className="btn-secondary">Browse the atlas</Link>
      </div>
    </div>
  );
}
