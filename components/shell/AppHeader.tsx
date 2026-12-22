import Link from "next/link";
import Image from "next/image";

const links = [
  { href: "/", label: "Home", glyph: "◈", description: "Front page: continue a scenario and browse the four surfaces." },
  { href: "/campaign", label: "Library", glyph: "▤", description: "Campaigns and scenarios: play rounds and finales." },
  { href: "/atlas", label: "Atlas", glyph: "❖", description: "Long-form articles, the concept graph and the map." },
  { href: "/multiplayer", label: "Verse Relay", glyph: "❦", description: "Four-player verse race, plus solo verses practice." },
  { href: "/collage", label: "Collage", glyph: "▦", description: "Arrange quote cards into a collage. Unscored and untimed." },
];

export function AppHeader() {
  return (
    <>
      <header className="header-texture sticky top-0 z-30 border-b border-outline-quiet/60 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-headline text-lg font-semibold tracking-tight text-parchment focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            <Image
              src="/images/emblem.jpg"
              alt=""
              width={30}
              height={30}
              className="rounded-full outline outline-1 outline-gold-leaf/40"
            />
            The Scholar&apos;s Library
          </Link>
          <nav aria-label="Primary" className="hidden gap-6 font-label text-sm text-faded md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                title={link.description}
                className="transition-colors hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-quiet/60 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                title={link.description}
                className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 text-center font-label text-[10px] leading-tight text-faded hover:text-gold focus-visible:text-gold"
              >
                <span aria-hidden="true" className="text-base leading-none">{link.glyph}</span>
                <span className="whitespace-nowrap">{link.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
