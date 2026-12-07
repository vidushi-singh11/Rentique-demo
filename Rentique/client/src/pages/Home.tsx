import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarCheck, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { PageLayout } from '../components/layout/PageLayout';
import { ProductCard } from '../components/product/ProductCard';
import { productService } from '../services/apiServices';

import { useAuthStore } from '../store/authStore';

export function Home() {
  const { user } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState('');
  const navigate = useNavigate();

  const { data: featured } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => productService.list({ limit: 8, sort: 'newest' }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm) params.set('q', searchTerm);
    if (city) params.set('city', city);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <PageLayout>
      {/* Hero */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-mocha font-medium">
            The Art of Renting
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-medium text-charcoal leading-[1.1]">
            Find Your Next Favourite Look.
          </h1>
          <p className="text-base text-espresso/80 max-w-lg leading-relaxed">
            Discover curated outfits and accessories for every occasion. Wear what you love,
            without owning it.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link to="/explore">
              <Button size="lg">Explore Collection</Button>
            </Link>
            {(!user || user.role === 'LISTER') && (
              <Link to={user ? '/lister/products/new' : '/register'}>
                <Button variant="secondary" size="lg">
                  List Your Item
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/5] rounded-modal overflow-hidden bg-champagne">
            <img
              src="https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=1000"
              alt="Curated occasion wear"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <section className="max-w-[1000px] mx-auto px-5 md:px-8 -mt-4 mb-16">
        <form
          onSubmit={handleSearch}
          className="bg-white border border-taupe/40 rounded-modal p-4 md:p-5 shadow-card grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="What are you looking for? (e.g., Red lehenga, Satin gown)"
            className="md:col-span-6 h-11 px-3.5 border border-taupe/40 rounded-btn text-sm focus:outline-none focus:border-mocha"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g., Delhi, Mumbai)"
            className="md:col-span-3 h-11 px-3.5 border border-taupe/40 rounded-btn text-sm focus:outline-none focus:border-mocha"
          />
          <Button type="submit" className="md:col-span-3 w-full">
            Find Your Style
          </Button>
        </form>
      </section>

      {/* Trending Rentals */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-mocha">Curated Edit</p>
            <h2 className="font-display text-3xl text-charcoal mt-1">Trending Rentals</h2>
          </div>
          <Link to="/explore" className="text-sm text-mocha hover:underline inline-flex items-center gap-1">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {featured?.data?.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>

      {/* How Rentique Works */}
      <section className="bg-champagne/45 py-16 mt-12">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8">
          <h2 className="font-display text-3xl text-center text-charcoal mb-12">
            How Rentique Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-7 rounded-card border border-taupe/25">
              <Search size={24} strokeWidth={1.5} className="text-mocha mb-4" />
              <h3 className="font-display text-xl mb-2">1. Discover</h3>
              <p className="text-sm text-espresso/75 leading-relaxed">
                Filter by occasion, city, size, and budget to find authentic pieces near you.
              </p>
            </div>
            <div className="bg-white p-7 rounded-card border border-taupe/25">
              <CalendarCheck size={24} strokeWidth={1.5} className="text-mocha mb-4" />
              <h3 className="font-display text-xl mb-2">2. Estimate &amp; Request</h3>
              <p className="text-sm text-espresso/75 leading-relaxed">
                Select your dates for an upfront cost breakdown with refundable deposit details.
              </p>
            </div>
            <div className="bg-white p-7 rounded-card border border-taupe/25">
              <Sparkles size={24} strokeWidth={1.5} className="text-mocha mb-4" />
              <h3 className="font-display text-xl mb-2">3. Enjoy &amp; Return</h3>
              <p className="text-sm text-espresso/75 leading-relaxed">
                Wear it for your occasion and return it smoothly to the lister.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sustainability */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 text-center">
        <span className="inline-block px-3 py-1 bg-sage/20 text-espresso text-xs uppercase tracking-widest rounded-btn mb-4">
          Sustainable Fashion
        </span>
        <h2 className="font-display text-3xl md:text-4xl text-charcoal">
          Fashion That Goes Further.
        </h2>
        <p className="text-sm md:text-base text-espresso/75 max-w-xl mx-auto mt-3">
          One beautiful piece. Multiple occasions. A more thoughtful way to enjoy fashion.
        </p>
      </section>
    </PageLayout>
  );
}
