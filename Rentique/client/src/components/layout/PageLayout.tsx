import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Footer() {
  return (
    <footer className="bg-espresso text-ivory mt-20">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <p className="font-display text-2xl tracking-[0.14em] mb-3">RENTIQUE</p>
          <p className="text-sm text-ivory/75 leading-relaxed">
            Style More. Own Less. Curated fashion rentals across India.
          </p>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest text-taupe mb-4">Explore</h4>
          <ul className="space-y-2 text-sm text-ivory/80">
            <li><Link to="/explore" className="hover:text-white">All Products</Link></li>
            <li><Link to="/explore?occasion=Wedding" className="hover:text-white">Occasion Wear</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest text-taupe mb-4">For Listers</h4>
          <ul className="space-y-2 text-sm text-ivory/80">
            <li><Link to="/lister/products/new" className="hover:text-white">List Your Item</Link></li>
            <li><Link to="/lister/dashboard" className="hover:text-white">Lister Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest text-taupe mb-4">Trust &amp; Policy</h4>
          <ul className="space-y-2 text-sm text-ivory/80">
            <li>Authentic Condition Disclosures</li>
            <li>Transparent Security Deposits</li>
            <li>Verified Listers</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/15 py-5 text-center text-xs text-ivory/60">
        © {new Date().getFullYear()} Rentique. All rights reserved.
      </div>
    </footer>
  );
}

export function PageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-espresso">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
