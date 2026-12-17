const links = [
  { href: 'https://transitmatters.org/transitmatters-labs', label: 'About' },
  { href: 'https://transitmatters.org/join', label: 'Join' },
  { href: 'https://transitmatters.org/donate', label: 'Donate' },
  { href: 'https://github.com/transitmatters/shutdown-tracker', label: 'Source code' },
];

const Footer = () => (
  <footer className="mx-auto mt-10 flex max-w-[1440px] flex-col gap-3 border-t border-rule px-5 py-6 text-meta text-mute md:flex-row md:items-center md:justify-between md:px-14">
    <p>
      A project of{' '}
      <a href="https://transitmatters.org" className="font-bold text-ink hover:underline">
        TransitMatters
      </a>
      . Dates come from MBTA announcements and are subject to change.
    </p>
    <nav aria-label="TransitMatters" className="flex gap-5">
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="font-bold text-ink hover:underline"
        >
          {link.label}
        </a>
      ))}
    </nav>
  </footer>
);

export default Footer;
