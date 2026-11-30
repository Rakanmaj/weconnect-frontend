import Link from "@/router";
import { usePathname } from "@/router";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BadgeDollarSign, Building2, Code2, Compass, Info, Menu, X } from "lucide-react";
import { PUBLIC_NAV, BRAND } from "@/lib/constants";
import { Logo, BrandTagline } from "@/components/brand/logo";
import { PublicExperience, PublicPageTransition } from "@/components/public/public-motion";
const publicNavIcons = {
    "/how-it-works": Compass,
    "/developers": Code2,
    "/companies": Building2,
    "/pricing": BadgeDollarSign,
    "/about": Info,
};
export function PublicNavbar() {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const mobileButton = useRef(null);
    useEffect(() => {
        if (!mobileOpen) return;
        function closeWithEscape(event) {
            if (event.key !== "Escape") return;
            setMobileOpen(false);
            mobileButton.current?.focus();
        }
        function closeOnDesktop(event) {
            if (event.matches) setMobileOpen(false);
        }
        const desktop = window.matchMedia("(min-width: 56em)");
        window.addEventListener("keydown", closeWithEscape);
        desktop.addEventListener("change", closeOnDesktop);
        return () => {
            window.removeEventListener("keydown", closeWithEscape);
            desktop.removeEventListener("change", closeOnDesktop);
        };
    }, [mobileOpen]);

    return (<header className="public-navbar">
      <div className="public-navbar-inner mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="WeConnect home" className="public-brand-link focus-ring" onClick={() => setMobileOpen(false)}>
          <Logo variant="horizontal"/>
        </Link>

        <nav className="public-navbar-links" aria-label="Main navigation">
          {PUBLIC_NAV.map((item) => {
            const active = pathname === item.href;
            return (<Link key={item.href} href={item.href} className="public-nav-link focus-ring" aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>);
        })}
        </nav>

        <div className="public-navbar-actions">
          <Link href="/login" className="public-nav-link focus-ring">
            Sign in
          </Link>
          <Link href="/register" className="public-nav-cta focus-ring">
            Get started <ArrowUpRight size={15} aria-hidden="true"/>
          </Link>
        </div>

        <button type="button" ref={mobileButton} className="public-menu-toggle focus-ring" onClick={() => setMobileOpen(open => !open)}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} aria-controls="public-mobile-navigation">
          {mobileOpen ? <X size={21} aria-hidden="true"/> : <Menu size={21} aria-hidden="true"/>}
        </button>
      </div>

      <nav id="public-mobile-navigation" className="public-navbar-mobile" aria-label="Main navigation" hidden={!mobileOpen}>
        {PUBLIC_NAV.map(item => {
            const Icon = publicNavIcons[item.href] ?? Compass;
            return (
                <Link key={item.href} href={item.href} className="public-nav-link focus-ring"
                  aria-current={pathname === item.href ? "page" : undefined} onClick={() => setMobileOpen(false)}>
                  <Icon size={18} aria-hidden="true"/>
                  {item.label}
                </Link>
            );
        })}
        <div className="public-mobile-actions">
          <Link href="/login" className="public-nav-link focus-ring" onClick={() => setMobileOpen(false)}>Sign in</Link>
          <Link href="/register" className="public-nav-cta focus-ring" onClick={() => setMobileOpen(false)}>
            Get started <ArrowUpRight size={15} aria-hidden="true"/>
          </Link>
        </div>
      </nav>
    </header>);
}
export function PublicFooter() {
    return (<footer className="border-t border-border bg-white mt-auto">
      <div className="mx-auto max-w-7xl px-4 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2 mb-3">
              <Logo variant="horizontal"/>
            </Link>
            <BrandTagline className="mb-3"/>
            <p className="text-body-sm text-muted max-w-xs">
              {BRAND.tagline}
            </p>
          </div>
          <div>
            <h4 className="text-label text-navy mb-3">Product</h4>
            <ul className="space-y-2">
              {["How It Works", "For Developers", "For Companies", "Pricing"].map((item) => (<li key={item}>
                  <Link href={`/${item.toLowerCase().replace(/ /g, "-").replace("for-", "")}`} className="text-body-sm text-muted hover:text-navy">
                    {item}
                  </Link>
                </li>))}
            </ul>
          </div>
          <div>
            <h4 className="text-label text-navy mb-3">Company</h4>
            <ul className="space-y-2">
              <li><Link href="/about" className="text-body-sm text-muted hover:text-navy">About</Link></li>
              <li><Link href="/contact" className="text-body-sm text-muted hover:text-navy">Contact</Link></li>
              <li><Link href="/faq" className="text-body-sm text-muted hover:text-navy">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-label text-navy mb-3">Legal</h4>
            <ul className="space-y-2">
              <li><Link href="/privacy" className="text-body-sm text-muted hover:text-navy">Privacy</Link></li>
              <li><Link href="/terms" className="text-body-sm text-muted hover:text-navy">Terms</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row justify-between gap-4">
          <p className="text-caption">© 2026 WeConnect. All rights reserved.</p>
          <p className="text-caption">Developers prove ability. Companies see performance.</p>
        </div>
      </div>
    </footer>);
}
export function PublicLayout({ children }) {
    return (<PublicExperience>
      <PublicNavbar />
      <PublicPageTransition>{children}</PublicPageTransition>
      <PublicFooter />
    </PublicExperience>);
}
