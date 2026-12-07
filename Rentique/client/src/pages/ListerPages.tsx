import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/ProtectedRoute';
import { PageLayout } from '../components/layout/PageLayout';
import { productService, rentalService, userService } from '../services/apiServices';
import { useAuthStore } from '../store/authStore';
import type { Product, ProductImage } from '../types';
import { formatINR } from '../utils/currency';

const OCCASION_OPTIONS = [
  'Wedding',
  'Engagement',
  'Reception',
  'Party',
  'Festival',
  'Formal',
  'Photoshoot',
  'Vacation',
];

const STATUS_TONE: Record<string, 'neutral' | 'success' | 'warning' | 'error'> = {
  APPROVED: 'success',
  PENDING: 'warning',
  DRAFT: 'neutral',
  REJECTED: 'error',
  INACTIVE: 'neutral',
};

export function ListerDashboard() {
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-listings'],
    queryFn: productService.myListings,
    enabled: Boolean(user?.listerProfile),
  });

  const { data: requests } = useQuery({
    queryKey: ['lister-requests'],
    queryFn: rentalService.myListingRequests,
    enabled: Boolean(user?.listerProfile),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => productService.deactivate(id),
    onSuccess: () => {
      toast.success('Listing deactivated');
      qc.invalidateQueries({ queryKey: ['my-listings'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
    onError: () => toast.error('Could not deactivate listing'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      rentalService.updateStatus(id, status),
    onSuccess: () => {
      toast.success('Rental status updated');
      qc.invalidateQueries({ queryKey: ['lister-requests'] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Update failed';
      toast.error(msg);
    },
  });

  return (
    <PageLayout>
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-charcoal">Lister Dashboard</h1>
            <p className="text-sm text-espresso/70 mt-1">
              Manage your listings and incoming rental requests.
            </p>
          </div>
          <Link to="/lister/products/new">
            <Button>Add New Listing</Button>
          </Link>
        </div>

        <section>
          <h2 className="font-display text-2xl text-charcoal mb-4">My Listings</h2>
          {isLoading ? (
            <Loader />
          ) : !listings?.length ? (
            <div className="bg-white p-8 rounded-card border border-taupe/25 text-center space-y-3">
              <p className="text-sm text-espresso/70">No listings yet.</p>
              <Link to="/lister/products/new">
                <Button size="sm">Create Your First Listing</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {listings.map((p) => {
                const img = p.images.find((i) => i.is_primary)?.image_url || p.images[0]?.image_url;
                return (
                  <div
                    key={p._id}
                    className="bg-white rounded-card border border-taupe/25 overflow-hidden flex flex-col"
                  >
                    {img && (
                      <div className="aspect-[4/3] bg-champagne/30 overflow-hidden">
                        <img src={img} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-medium text-charcoal">{p.title}</h3>
                          <Badge tone={STATUS_TONE[p.status] || 'neutral'}>{p.status}</Badge>
                        </div>
                        <p className="text-sm text-espresso/80 mt-1">
                          {formatINR(p.rental_price_per_day)} / day · Size {p.size}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-taupe/20">
                        <Link to={`/products/${p._id}`} className="flex-1">
                          <Button size="sm" variant="secondary" className="w-full">
                            View
                          </Button>
                        </Link>
                        <Link to={`/lister/products/${p._id}/edit`} className="flex-1">
                          <Button size="sm" variant="secondary" className="w-full">
                            Edit
                          </Button>
                        </Link>
                        {p.status !== 'INACTIVE' && (
                          <Button
                            size="sm"
                            variant="text"
                            onClick={() => deactivateMutation.mutate(p._id)}
                          >
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-display text-2xl text-charcoal mb-4">Incoming Rental Requests</h2>
          {!requests?.length ? (
            <p className="text-sm text-espresso/70">No incoming requests yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div
                  key={r._id}
                  className="bg-white p-5 rounded-card border border-taupe/25 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-medium text-charcoal">{r.product_id?.title}</h3>
                    <p className="text-xs text-espresso/70">
                      Renter: {r.renter_id?.full_name} · {r.start_date.slice(0, 10)} to{' '}
                      {r.end_date.slice(0, 10)} · {formatINR(r.total_amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{r.status}</Badge>
                    {r.status === 'REQUESTED' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => statusMutation.mutate({ id: r._id, status: 'CONFIRMED' })}
                        >
                          Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => statusMutation.mutate({ id: r._id, status: 'REJECTED' })}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageLayout>
  );
}

function ProductForm({ existingProduct }: { existingProduct?: Product }) {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: productService.getCategories,
  });

  const [title, setTitle] = useState(existingProduct?.title || '');
  const [categoryId, setCategoryId] = useState(
    existingProduct?.category_id?._id || (existingProduct?.category_id as unknown as string) || ''
  );
  const [brand, setBrand] = useState(existingProduct?.brand || '');
  const [genderStyle, setGenderStyle] = useState<'MEN' | 'WOMEN' | 'UNISEX'>(
    existingProduct?.gender_style || 'UNISEX'
  );
  const [description, setDescription] = useState(existingProduct?.description || '');

  const [size, setSize] = useState(existingProduct?.size || 'M');
  const [colour, setColour] = useState(existingProduct?.colour || '');
  const [material, setMaterial] = useState(existingProduct?.material || '');
  const [occasions, setOccasions] = useState<string[]>(existingProduct?.occasion || []);
  const [condition, setCondition] = useState<Product['condition']>(
    existingProduct?.condition || 'LIKE_NEW'
  );
  const [usageCount, setUsageCount] = useState(String(existingProduct?.usage_count ?? 0));
  const [conditionNotes, setConditionNotes] = useState(existingProduct?.condition_notes || '');

  const [priceRupees, setPriceRupees] = useState(
    existingProduct ? String(Math.round(existingProduct.rental_price_per_day / 100)) : '800'
  );
  const [depositRupees, setDepositRupees] = useState(
    existingProduct ? String(Math.round(existingProduct.security_deposit / 100)) : '1500'
  );
  const [cleaningRupees, setCleaningRupees] = useState(
    existingProduct ? String(Math.round((existingProduct.cleaning_fee || 0) / 100)) : '0'
  );
  const [deliveryRupees, setDeliveryRupees] = useState(
    existingProduct ? String(Math.round((existingProduct.delivery_fee || 0) / 100)) : '0'
  );
  const [lateFeeRupees, setLateFeeRupees] = useState(
    existingProduct ? String(Math.round((existingProduct.late_fee_per_day || 0) / 100)) : '0'
  );
  const [minDuration, setMinDuration] = useState(String(existingProduct?.min_duration ?? 1));
  const [maxDuration, setMaxDuration] = useState(
    existingProduct?.max_duration ? String(existingProduct.max_duration) : ''
  );

  const [city, setCity] = useState(existingProduct?.city || user?.city || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [publicLocation, setPublicLocation] = useState(existingProduct?.public_location || '');
  const [pickupAvailable, setPickupAvailable] = useState(
    existingProduct?.pickup_available ?? true
  );
  const [deliveryAvailable, setDeliveryAvailable] = useState(
    existingProduct?.delivery_available ?? false
  );

  const [images, setImages] = useState<ProductImage[]>(
    existingProduct?.images?.length
      ? existingProduct.images
      : [
          {
            image_url: '',
            image_type: 'FRONT',
            is_primary: true,
            display_order: 0,
          },
        ]
  );

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!categoryId && categories?.[0]?._id) {
      setCategoryId(categories[0]._id);
    }
  }, [categories, categoryId]);

  const toggleOccasion = (occ: string) => {
    setOccasions((prev) => (prev.includes(occ) ? prev.filter((o) => o !== occ) : [...prev, occ]));
  };

  const addImageSlot = () => {
    if (images.length >= 8) {
      toast.error('Maximum 8 images allowed');
      return;
    }
    setImages((prev) => [
      ...prev,
      {
        image_url: '',
        image_type: 'DETAIL',
        is_primary: false,
        display_order: prev.length,
      },
    ]);
  };

  const updateImage = (index: number, patch: Partial<ProductImage>) => {
    setImages((prev) =>
      prev.map((img, i) => {
        if (patch.is_primary) {
          return i === index ? { ...img, ...patch, is_primary: true } : { ...img, is_primary: false };
        }
        return i === index ? { ...img, ...patch } : img;
      })
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((i) => i.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next.map((img, i) => ({ ...img, display_order: i }));
    });
  };

  const handleFileUpload = async (index: number, file?: File) => {
    if (!file) return;
    try {
      const presign = await userService.presignUpload({
        folder: 'product-images',
        content_type: (file.type as 'image/jpeg' | 'image/png' | 'image/webp') || 'image/jpeg',
        file_name: file.name,
      });

      if (presign.provider === 's3' && presign.uploadUrl && presign.publicUrl) {
        await fetch(presign.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        updateImage(index, { image_url: presign.publicUrl });
        toast.success('Image uploaded');
      } else {
        toast.info('Cloud storage keys not set in server/.env; paste an image URL instead.');
      }
    } catch {
      toast.error('Image upload failed');
    }
  };

  const submitForm = async (isDraft: boolean) => {
    const validImages = images.filter((i) => i.image_url.trim().length > 0);
    if (!validImages.length) {
      toast.error('At least one product image URL is required');
      return;
    }

    setSubmitting(true);
    try {
      if (!user?.listerProfile) {
        const lp = await userService.createListerProfile({
          lister_type: 'INDIVIDUAL',
          public_location: publicLocation || `${city}, ${stateName}`,
        });
        if (user) setUser({ ...user, role: 'LISTER', listerProfile: lp });
      }

      const payload = {
        category_id: categoryId || categories?.[0]?._id,
        title,
        description,
        brand: brand || undefined,
        gender_style: genderStyle,
        size,
        colour,
        material: material || undefined,
        occasion: occasions,
        condition,
        usage_count: Number(usageCount) || 0,
        condition_notes: conditionNotes || undefined,
        rental_price_per_day: Math.round(Number(priceRupees) * 100),
        security_deposit: Math.round(Number(depositRupees) * 100),
        cleaning_fee: Math.round(Number(cleaningRupees) * 100),
        delivery_fee: Math.round(Number(deliveryRupees) * 100),
        late_fee_per_day: Math.round(Number(lateFeeRupees) * 100),
        min_duration: Number(minDuration) || 1,
        max_duration: maxDuration ? Number(maxDuration) : undefined,
        city,
        state: stateName || undefined,
        public_location: publicLocation || city,
        pickup_available: pickupAvailable,
        delivery_available: deliveryAvailable,
        images: validImages,
        is_draft: isDraft,
      };

      if (existingProduct) {
        await productService.update(existingProduct._id, payload);
        toast.success('Listing updated');
      } else {
        await productService.create(payload);
        toast.success(isDraft ? 'Saved as draft' : 'Listing published');
      }

      qc.invalidateQueries({ queryKey: ['my-listings'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      navigate('/lister/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not save listing';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitForm(false);
      }}
      className="space-y-6"
    >
      {/* Section 1: Basic Info */}
      <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-4">
        <h2 className="font-display text-xl text-charcoal">1. Basic Information</h2>
        <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
            >
              {categories?.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Input label="Brand / Designer" value={brand} onChange={(e) => setBrand(e.target.value)} />
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
              Style / Gender
            </label>
            <select
              value={genderStyle}
              onChange={(e) => setGenderStyle(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
              className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
            >
              <option value="WOMEN">Women</option>
              <option value="MEN">Men</option>
              <option value="UNISEX">Unisex</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
            Description
          </label>
          <textarea
            required
            minLength={10}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 bg-white border border-taupe rounded-btn text-sm"
          />
        </div>
      </div>

      {/* Section 2: Details & Condition */}
      <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-4">
        <h2 className="font-display text-xl text-charcoal">2. Details &amp; Condition</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Input label="Size" required value={size} onChange={(e) => setSize(e.target.value)} />
          <Input label="Colour" required value={colour} onChange={(e) => setColour(e.target.value)} />
          <Input label="Fabric / Material" value={material} onChange={(e) => setMaterial(e.target.value)} />
          <Input
            label="Times Used"
            type="number"
            min={0}
            value={usageCount}
            onChange={(e) => setUsageCount(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
              Condition
            </label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as Product['condition'])}
              className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
            >
              <option value="BRAND_NEW">Brand New</option>
              <option value="LIKE_NEW">Like New</option>
              <option value="GENTLY_USED">Gently Used</option>
              <option value="USED">Used</option>
              <option value="NEEDS_ATTENTION">Needs Attention</option>
            </select>
          </div>
          <Input
            label="Condition Notes (stains, alterations)"
            value={conditionNotes}
            onChange={(e) => setConditionNotes(e.target.value)}
          />
        </div>
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-espresso block mb-2">
            Occasions
          </span>
          <div className="flex flex-wrap gap-2">
            {OCCASION_OPTIONS.map((occ) => {
              const active = occasions.includes(occ);
              return (
                <button
                  type="button"
                  key={occ}
                  onClick={() => toggleOccasion(occ)}
                  className={`px-3 py-1.5 text-xs rounded-btn border transition-colors ${
                    active
                      ? 'bg-mocha text-white border-mocha'
                      : 'bg-white text-espresso border-taupe hover:bg-champagne/40'
                  }`}
                >
                  {occ}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 3: Photographs */}
      <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-charcoal">3. Photographs (Max 8)</h2>
          <Button type="button" size="sm" variant="secondary" onClick={addImageSlot}>
            <Plus size={14} className="mr-1" /> Add Image
          </Button>
        </div>
        <div className="space-y-3">
          {images.map((img, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border border-taupe/25 p-3 rounded-btn">
              <div className="md:col-span-5">
                <Input
                  label={`Image ${idx + 1} URL`}
                  value={img.image_url}
                  onChange={(e) => updateImage(idx, { image_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="md:col-span-3">
                <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
                  View Type
                </label>
                <select
                  value={img.image_type}
                  onChange={(e) =>
                    updateImage(idx, { image_type: e.target.value as ProductImage['image_type'] })
                  }
                  className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
                >
                  <option value="FRONT">Front</option>
                  <option value="BACK">Back</option>
                  <option value="SIDE">Side</option>
                  <option value="DETAIL">Detail</option>
                  <option value="DAMAGE">Damage</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-2 text-xs text-espresso h-11 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={img.is_primary}
                    onChange={() => updateImage(idx, { is_primary: true })}
                  />
                  Primary
                </label>
              </div>
              <div className="md:col-span-2 flex items-center justify-end gap-2 h-11">
                <label className="text-xs text-mocha underline cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFileUpload(idx, e.target.files?.[0])}
                  />
                </label>
                {images.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => removeImage(idx)}
                    className="text-[#A6534B]"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: Pricing */}
      <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-4">
        <h2 className="font-display text-xl text-charcoal">4. Pricing &amp; Duration</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Input
            label="Daily Price (₹)"
            type="number"
            min={1}
            required
            value={priceRupees}
            onChange={(e) => setPriceRupees(e.target.value)}
          />
          <Input
            label="Security Deposit (₹)"
            type="number"
            min={0}
            required
            value={depositRupees}
            onChange={(e) => setDepositRupees(e.target.value)}
          />
          <Input
            label="Cleaning Fee (₹)"
            type="number"
            min={0}
            value={cleaningRupees}
            onChange={(e) => setCleaningRupees(e.target.value)}
          />
          <Input
            label="Delivery Fee (₹)"
            type="number"
            min={0}
            value={deliveryRupees}
            onChange={(e) => setDeliveryRupees(e.target.value)}
          />
          <Input
            label="Late Fee / Day (₹)"
            type="number"
            min={0}
            value={lateFeeRupees}
            onChange={(e) => setLateFeeRupees(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min Days"
              type="number"
              min={1}
              value={minDuration}
              onChange={(e) => setMinDuration(e.target.value)}
            />
            <Input
              label="Max Days"
              type="number"
              min={1}
              value={maxDuration}
              onChange={(e) => setMaxDuration(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Section 5: Location */}
      <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-4">
        <h2 className="font-display text-xl text-charcoal">5. Location &amp; Handover</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
          <Input label="State" value={stateName} onChange={(e) => setStateName(e.target.value)} />
          <Input
            label="Public Locality"
            required
            value={publicLocation}
            onChange={(e) => setPublicLocation(e.target.value)}
            placeholder="e.g., Bandra West"
          />
        </div>
        <div className="flex gap-6 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={pickupAvailable}
              onChange={(e) => setPickupAvailable(e.target.checked)}
            />
            Pickup Available
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryAvailable}
              onChange={(e) => setDeliveryAvailable(e.target.checked)}
            />
            Delivery Available
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {!existingProduct && (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            isLoading={submitting}
            onClick={() => submitForm(true)}
          >
            Save as Draft
          </Button>
        )}
        <Button type="submit" size="lg" isLoading={submitting}>
          {existingProduct ? 'Save Changes' : 'Publish Listing'}
        </Button>
      </div>
    </form>
  );
}

export function AddProduct() {
  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto px-5 py-10">
        <h1 className="font-display text-3xl text-charcoal mb-6">List an Item</h1>
        <ProductForm />
      </div>
    </PageLayout>
  );
}

export function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { data: product, isLoading } = useQuery({
    queryKey: ['my-listing', id],
    queryFn: () => productService.getMyListingById(id!),
    enabled: Boolean(id),
  });

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto px-5 py-10">
        <h1 className="font-display text-3xl text-charcoal mb-6">Edit Listing</h1>
        {isLoading ? <Loader /> : product ? <ProductForm existingProduct={product} /> : <p>Not found</p>}
      </div>
    </PageLayout>
  );
}
