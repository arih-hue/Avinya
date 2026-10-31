import { dateLine, site } from "@/lib/site";

const EXPLORE = [
  { label: "Home", href: "#home" },
  { label: "The Journey", href: "#journey" },
  { label: "Events", href: "#events" },
  { label: "Hack2Future", href: "#hack2future" },
  { label: "Register", href: "#register" },
];

function Soon() {
  return <span className="ml-2 text-bone/35">· soon</span>;
}

export function Footer() {
  return (
    <footer id="footer" className="relative border-t border-bone/15 bg-ink px-5 pb-10 pt-20 sm:px-14">
      <div className="mx-auto max-w-7xl">
        <p className="font-display fr-sharp text-[clamp(3.4rem,15vw,13rem)] font-semibold leading-[0.82] tracking-[0.01em]">
          AVINYA
          <span className="ml-[0.1em] text-ember">’27</span>
        </p>

        <div className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="label text-bone/45">The Festival</h3>
            <p className="mt-4 leading-relaxed text-bone/85">
              {site.institute}
              <br />
              Techno-cultural festival
              <br />
              {dateLine}
            </p>
          </div>

          <div>
            <h3 className="label text-bone/45">Explore</h3>
            <ul className="mt-4 space-y-2">
              {EXPLORE.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-bone/85 underline-offset-4 transition-colors hover:text-ember hover:underline">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="label text-bone/45">Follow</h3>
            <ul className="mt-4 space-y-2">
              {site.socials.map((s) => (
                <li key={s.label}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-bone/85 underline-offset-4 hover:text-ember hover:underline">
                      {s.label}
                    </a>
                  ) : (
                    <span className="text-bone/60">
                      {s.label}
                      <Soon />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="label text-bone/45">Contact</h3>
            <ul className="mt-4 space-y-2 text-bone/85">
              <li>
                {site.contact.email ? (
                  <a href={`mailto:${site.contact.email}`} className="underline-offset-4 hover:text-ember hover:underline">
                    {site.contact.email}
                  </a>
                ) : (
                  <span className="text-bone/60">
                    Email
                    <Soon />
                  </span>
                )}
              </li>
              <li>
                {site.contact.phone ? (
                  <a href={`tel:${site.contact.phone}`} className="underline-offset-4 hover:text-ember hover:underline">
                    {site.contact.phone}
                  </a>
                ) : (
                  <span className="text-bone/60">
                    Phone
                    <Soon />
                  </span>
                )}
              </li>
              <li className="pt-3">
                <a
                  href={site.hack2future.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#8fd0ff] underline-offset-4 hover:underline"
                >
                  Hack2Future ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p className="label mt-20 border-t border-bone/10 pt-6 text-[0.62rem] text-bone/40">
          © {site.year} AVINYA · {site.institute}
        </p>
      </div>
    </footer>
  );
}
