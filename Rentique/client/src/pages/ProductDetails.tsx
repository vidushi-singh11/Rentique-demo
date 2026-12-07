import { useMutation, useQuery } from '@tanstack/react-query';
import { Calendar, MessageSquare, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/ProtectedRoute';
import { PageLayout } from '../components/layout/PageLayout';
import { productService, rentalService } from '../services/apiServices';
import { useAuthStore } from '../store/authStore';
import { formatINR } from '../utils/currency';

export function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [activeImage, setActiveImage] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deliveryOption, setDeliveryOption] = useState<'PICKUP' | 'DELIVERY'>('PICKUP');
  const [note, setNote] = useState('');
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState('');

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getById(id!),
    enabled: Boolean(id),
  });

  const { data: availability } = useQuery({
    queryKey: ['availability', id],
    queryFn: () => productService.getAvailability(id!),
    enabled: Boolean(id),
  });

  const { data: estimate, isFetching: estimating } = useQuery({
    queryKey: ['estimate', id, startDate, endDate, deliveryOption],
    queryFn: () =>
      rentalService.estimate({
        product_id: id!,
        start_date: startDate,
        end_date: endDate,
        delivery_option: deliveryOption,
      }),
    enabled: Boolean(id && startDate && endDate),
    retry: false,
  });

  const requestMutation = useMutation({
    mutationFn: () =>
      rentalService.create({
        product_id: id!,
        start_date: startDate,
        end_date: endDate,
        delivery_option: deliveryOption,
        renter_note: note || undefined,
      }),
    onSuccess: () => {
      toast.success('Rental request submitted');
      navigate('/my-rentals');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not submit rental request';
      toast.error(msg);
    },
  });

  const inquiryMutation = useMutation({
    mutationFn: () =>
      rentalService.sendInquiry({
        product_id: id!,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        delivery_option: deliveryOption,
        message: inquiryMessage,
      }),
    onSuccess: () => {
      toast.success('Inquiry sent to lister');
      setInquiryMessage('');
      setShowInquiry(false);
    },
    onError: () => toast.error('Could not send inquiry'),
  });

  if (isLoading) return <PageLayout><Loader /></PageLayout>;
  if (!product) {
    return (
      <PageLayout>
        <div className="max-w-xl mx-auto py-20 text-center">Listing not found.</div>
      </PageLayout>
    );
  }

  const displayImage = product.images[activeImage]?.image_url || product.images[0]?.image_url;

  return (
    <PageLayout>
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[3/4] rounded-card overflow-hidden bg-champagne/30">
            <img src={displayImage} alt={product.title} className="w-full h-full object-cover" />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-[3/4] rounded-btn overflow-hidden border-2 transition-colors ${
                    idx === activeImage ? 'border-mocha' : 'border-transparent'
                  }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Estimator */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge>{product.condition.replace('_', ' ')}</Badge>
              {product.lister_id?.verification_status === 'VERIFIED' && (
                <Badge tone="success">
                  <ShieldCheck size={12} className="mr-1" /> Verified Lister
                </Badge>
              )}
              {product.category_id?.name && <Badge>{product.category_id.name}</Badge>}
            </div>
            <h1 className="font-display text-3xl md:text-4xl text-charcoal">{product.title}</h1>
            <p className="text-sm text-espresso/70 mt-1">
              {product.brand || 'Curated Piece'} · Size {product.size} · {product.colour} ·{' '}
              {product.public_location}
            </p>
          </div>

          <div className="text-2xl font-medium text-espresso">
            {formatINR(product.rental_price_per_day)}
            <span className="text-sm font-normal text-espresso/70"> / day</span>
          </div>

          <p className="text-sm text-espresso/85 leading-relaxed">{product.description}</p>

          {/* Condition & Specs */}
          <div className="bg-champagne/35 p-4 rounded-card text-xs text-espresso/80 space-y-1">
            <p>
              <span className="font-medium">Listed by:</span>{' '}
              {product.lister_id?.business_name || 'Verified Individual Lister'} (
              {product.lister_id?.completed_rentals_count || 0} completed rentals)
            </p>
            {product.material && (
              <p>
                <span className="font-medium">Fabric / Material:</span> {product.material}
              </p>
            )}
            <p>
              <span className="font-medium">Previous Uses:</span> {product.usage_count}
              {product.condition_notes ? ` · ${product.condition_notes}` : ''}
            </p>
            <p>
              <span className="font-medium">Min Duration:</span> {product.min_duration} day(s)
              {product.max_duration ? ` · Max ${product.max_duration} days` : ''}
            </p>
          </div>

          {/* Upcoming Booked Dates */}
          {availability && availability.booked_dates.length > 0 && (
            <div className="text-xs text-espresso/75 flex items-start gap-2">
              <Calendar size={14} className="mt-0.5 text-mocha shrink-0" />
              <span>
                Already booked:{' '}
                {availability.booked_dates
                  .slice(0, 6)
                  .map((d) => d.slice(0, 10))
                  .join(', ')}
                {availability.booked_dates.length > 6 ? '...' : ''}
              </span>
            </div>
          )}

          {/* Rental Cost Estimator */}
          <div className="bg-white p-6 rounded-card border border-taupe/35 space-y-4">
            <h2 className="font-display text-xl text-charcoal">Estimate &amp; Request Rental</h2>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
                Handover Option
              </label>
              <select
                value={deliveryOption}
                onChange={(e) => setDeliveryOption(e.target.value as 'PICKUP' | 'DELIVERY')}
                className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
              >
                {product.pickup_available && <option value="PICKUP">Self Pickup</option>}
                {product.delivery_available && <option value="DELIVERY">Delivery</option>}
              </select>
            </div>

            {estimating && <p className="text-xs text-espresso/60">Calculating...</p>}

            {estimate && (
              <div className="border-t border-taupe/25 pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Rental ({estimate.rental_days} days)</span>
                  <span>{formatINR(estimate.rental_amount)}</span>
                </div>
                {estimate.additional_charges > 0 && (
                  <div className="flex justify-between">
                    <span>Cleaning / Delivery</span>
                    <span>{formatINR(estimate.additional_charges)}</span>
                  </div>
                )}
                <div className="flex justify-between text-espresso/75">
                  <span>Refundable Security Deposit</span>
                  <span>{formatINR(estimate.security_deposit)}</span>
                </div>
                <div className="flex justify-between font-semibold text-base pt-2 border-t border-taupe/25">
                  <span>Estimated Total</span>
                  <span>{formatINR(estimate.total_amount)}</span>
                </div>
                {!estimate.available && (
                  <p className="text-xs text-[#A6534B] pt-1">{estimate.availability_reason}</p>
                )}
              </div>
            )}

            <Input
              label="Message to Lister (Optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Pickup timing or sizing question..."
            />

            {user?.role === 'LISTER' ? (
              <p className="text-xs text-[#A6534B] bg-[#A6534B]/10 p-3 rounded-btn">
                Lister accounts cannot rent items. Sign in with a Renter account to rent.
              </p>
            ) : (
              <div className="space-y-2.5">
                <Button
                  className="w-full"
                  size="lg"
                  isLoading={requestMutation.isPending}
                  disabled={!startDate || !endDate || (estimate ? !estimate.available : false)}
                  onClick={() => {
                    if (!user) {
                      navigate('/login');
                      return;
                    }
                    requestMutation.mutate();
                  }}
                >
                  Request to Rent
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    if (!user) {
                      navigate('/login');
                      return;
                    }
                    setShowInquiry((prev) => !prev);
                  }}
                >
                  <MessageSquare size={15} className="mr-2" /> Contact Lister
                </Button>
              </div>
            )}

            {showInquiry && user?.role === 'USER' && (
              <div className="pt-3 border-t border-taupe/25 space-y-3">
                <textarea
                  rows={3}
                  minLength={5}
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  placeholder="Ask about fit, measurements, or pickup..."
                  className="w-full p-3 bg-white border border-taupe rounded-btn text-sm"
                />
                <Button
                  size="sm"
                  isLoading={inquiryMutation.isPending}
                  disabled={inquiryMessage.trim().length < 5}
                  onClick={() => inquiryMutation.mutate()}
                >
                  Send Inquiry
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
