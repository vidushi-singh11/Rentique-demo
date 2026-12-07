import { useMutation, useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/ProtectedRoute';
import { PageLayout } from '../components/layout/PageLayout';
import { ProductCard } from '../components/product/ProductCard';
import { productService, wishlistService } from '../services/apiServices';
import { useAuthStore } from '../store/authStore';

export function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [occasion, setOccasion] = useState(searchParams.get('occasion') || '');
  const [genderStyle, setGenderStyle] = useState(searchParams.get('gender_style') || '');
  const [size, setSize] = useState(searchParams.get('size') || '');
  const [condition, setCondition] = useState(searchParams.get('condition') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);

  // Sync state when Navbar links change URL params
  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || '');
    setCategoryId(searchParams.get('category_id') || '');
    setCity(searchParams.get('city') || '');
    setOccasion(searchParams.get('occasion') || '');
    setGenderStyle(searchParams.get('gender_style') || '');
    setSize(searchParams.get('size') || '');
    setCondition(searchParams.get('condition') || '');
    setMinPrice(searchParams.get('min_price') || '');
    setMaxPrice(searchParams.get('max_price') || '');
    setSort(searchParams.get('sort') || 'newest');
    setPage(1);
  }, [searchParams]);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: productService.getCategories,
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      'products',
      { q, category, categoryId, city, occasion, genderStyle, size, condition, minPrice, maxPrice, sort, page },
    ],
    queryFn: () =>
      productService.list({
        q: q || undefined,
        category: !categoryId && category ? category : undefined,
        category_id: categoryId || undefined,
        city: city || undefined,
        occasion: occasion || undefined,
        gender_style: genderStyle || undefined,
        size: size || undefined,
        condition: condition || undefined,
        min_price: minPrice ? Math.round(Number(minPrice) * 100) : undefined,
        max_price: maxPrice ? Math.round(Number(maxPrice) * 100) : undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const wishlistMutation = useMutation({
    mutationFn: (productId: string) => wishlistService.add(productId),
    onSuccess: () => toast.success('Saved to wishlist'),
    onError: () => toast.error('Sign in as a Renter to save items'),
  });

  const updateParam = (patch: Record<string, string>) => {
    const updated = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) updated.set(k, v);
      else updated.delete(k);
    });
    setSearchParams(updated);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
    setPage(1);
  };

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-charcoal">Filters</h2>
        <button type="button" onClick={clearFilters} className="text-xs text-mocha hover:underline">
          Clear all
        </button>
      </div>

      <Input
        label="Search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          updateParam({ q: e.target.value });
        }}
        placeholder="Lehenga, gown, brand..."
      />

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
          Category
        </label>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            updateParam({ category_id: e.target.value, category: '' });
          }}
          className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
        >
          <option value="">All Categories</option>
          {categories?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <Input
        label="City"
        value={city}
        onChange={(e) => {
          setCity(e.target.value);
          updateParam({ city: e.target.value });
        }}
        placeholder="New Delhi, Mumbai..."
      />

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
          Occasion
        </label>
        <select
          value={occasion}
          onChange={(e) => {
            setOccasion(e.target.value);
            updateParam({ occasion: e.target.value });
          }}
          className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
        >
          <option value="">All Occasions</option>
          <option value="Wedding">Wedding</option>
          <option value="Engagement">Engagement</option>
          <option value="Reception">Reception</option>
          <option value="Party">Party</option>
          <option value="Festival">Festival</option>
          <option value="Formal">Formal</option>
          <option value="Photoshoot">Photoshoot</option>
          <option value="Vacation">Vacation</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
            Style
          </label>
          <select
            value={genderStyle}
            onChange={(e) => {
              setGenderStyle(e.target.value);
              updateParam({ gender_style: e.target.value });
            }}
            className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
          >
            <option value="">Any</option>
            <option value="WOMEN">Women</option>
            <option value="MEN">Men</option>
            <option value="UNISEX">Unisex</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
            Size
          </label>
          <select
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              updateParam({ size: e.target.value });
            }}
            className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
          >
            <option value="">Any</option>
            <option value="XS">XS</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="Free Size">Free Size</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Input
          label="Min ₹/day"
          type="number"
          min={0}
          value={minPrice}
          onChange={(e) => {
            setMinPrice(e.target.value);
            updateParam({ min_price: e.target.value });
          }}
        />
        <Input
          label="Max ₹/day"
          type="number"
          min={0}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            updateParam({ max_price: e.target.value });
          }}
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
          Condition
        </label>
        <select
          value={condition}
          onChange={(e) => {
            setCondition(e.target.value);
            updateParam({ condition: e.target.value });
          }}
          className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
        >
          <option value="">Any Condition</option>
          <option value="BRAND_NEW">Brand New</option>
          <option value="LIKE_NEW">Like New</option>
          <option value="GENTLY_USED">Gently Used</option>
          <option value="USED">Used</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
          Sort By
        </label>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            updateParam({ sort: e.target.value });
          }}
          className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
        >
          <option value="newest">Recently Added</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>
    </div>
  );

  return (
    <PageLayout>
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-4xl text-charcoal">Discover Your Style</h1>
            <p className="text-sm text-espresso/70 mt-1">
              Explore pieces worth wearing.{data ? ` (${data.pagination.total} available)` : ''}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <SlidersHorizontal size={15} className="mr-1.5" /> Filters
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="hidden lg:block lg:col-span-3 bg-white p-5 rounded-card border border-taupe/25 h-fit">
            {filterPanel}
          </aside>

          {mobileFiltersOpen && (
            <div className="fixed inset-0 z-50 bg-black/40 lg:hidden flex justify-end">
              <div className="w-80 max-w-full bg-ivory h-full p-5 overflow-y-auto">
                <div className="flex justify-end mb-2">
                  <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                    <X size={20} />
                  </button>
                </div>
                {filterPanel}
              </div>
            </div>
          )}

          <div className="lg:col-span-9">
            {isLoading ? (
              <Loader />
            ) : data?.data.length === 0 ? (
              <div className="bg-white p-12 rounded-card border border-taupe/25 text-center space-y-3">
                <p className="font-display text-xl text-charcoal">No matching pieces found</p>
                <p className="text-sm text-espresso/70">
                  Try clearing some filters or searching another city.
                </p>
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  Reset Filters
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                  {data?.data.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      onToggleWishlist={
                        user?.role === 'USER' ? (id) => wishlistMutation.mutate(id) : undefined
                      }
                    />
                  ))}
                </div>

                {data && data.pagination.totalPages > 1 && (
                  <div className="flex justify-center gap-3 mt-10">
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="px-4 py-2 text-sm border border-taupe rounded-btn disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-2 text-sm">
                      Page {data.pagination.page} of {data.pagination.totalPages}
                    </span>
                    <button
                      disabled={page >= data.pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-4 py-2 text-sm border border-taupe rounded-btn disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
