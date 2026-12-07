import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Loader } from '../components/common/ProtectedRoute';
import { PageLayout } from '../components/layout/PageLayout';
import { ProductCard } from '../components/product/ProductCard';
import { disconnectSocket } from '../lib/socket';
import {
  authService,
  rentalService,
  userService,
  wishlistService,
} from '../services/apiServices';
import { useAuthStore } from '../store/authStore';
import { formatINR } from '../utils/currency';

export function Profile() {
  const { user, setUser, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const [phone, setPhone] = useState(user?.phone || '');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const handleLogout = async () => {
    await authService.logout();
    disconnectSocket();
    clearAuth();
    navigate('/');
  };

  const handleSendOtp = async () => {
    try {
      const res = await authService.sendOtp(phone);
      setOtpSent(true);
      toast.success(res?.devOtp ? `OTP sent (Dev: ${res.devOtp})` : 'OTP sent');
    } catch {
      toast.error('Failed to send OTP');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.verifyOtp({ phone, otp });
      if (user) setUser({ ...user, phone, phone_verified: true });
      toast.success('Phone verified');
    } catch {
      toast.error('Invalid or expired OTP');
    }
  };

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto px-5 py-12 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl text-charcoal">My Account</h1>
          <Button variant="secondary" size="sm" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>

        <div className="bg-white p-6 rounded-card border border-taupe/25 space-y-3 text-sm">
          <p><span className="font-medium">Name:</span> {user?.full_name}</p>
          <p>
            <span className="font-medium">Email:</span> {user?.email}{' '}
            <Badge tone={user?.email_verified ? 'success' : 'warning'}>
              {user?.email_verified ? 'Verified' : 'Unverified'}
            </Badge>
            {!user?.email_verified && (
              <Link to="/verify-email" className="text-xs text-mocha underline ml-2">
                Verify Email
              </Link>
            )}
          </p>
          <p>
            <span className="font-medium">Phone:</span> {user?.phone || 'Not set'}{' '}
            <Badge tone={user?.phone_verified ? 'success' : 'warning'}>
              {user?.phone_verified ? 'Verified' : 'Unverified'}
            </Badge>
          </p>
          <p><span className="font-medium">Location:</span> {user?.city}, {user?.state}</p>
          <p><span className="font-medium">Role:</span> <Badge>{user?.role}</Badge></p>
        </div>

        {!user?.phone_verified && (
          <form
            onSubmit={handleVerifyOtp}
            className="bg-white p-6 rounded-card border border-taupe/25 space-y-3"
          >
            <h2 className="font-display text-xl text-charcoal">Verify Mobile Number</h2>
            <div className="flex gap-2 items-end">
              <Input
                label="Mobile Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
              <Button type="button" variant="secondary" onClick={handleSendOtp}>
                Send OTP
              </Button>
            </div>
            {otpSent && (
              <div className="flex gap-2 items-end">
                <Input
                  label="6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                />
                <Button type="submit">Verify OTP</Button>
              </div>
            )}
          </form>
        )}

        <div className="flex flex-wrap gap-3">
          <Link to="/profile/edit"><Button variant="secondary">Edit Profile</Button></Link>
          {user?.role === 'USER' && (
            <>
              <Link to="/my-rentals"><Button>Renter Dashboard</Button></Link>
              <Link to="/wishlist"><Button variant="secondary">Wishlist</Button></Link>
            </>
          )}
          {user?.role === 'LISTER' && (
            <>
              <Link to="/lister/dashboard"><Button>Lister Dashboard</Button></Link>
              <Link to="/lister/products/new"><Button variant="secondary">Add Listing</Button></Link>
            </>
          )}
          <Link to="/notifications"><Button variant="secondary">Notifications</Button></Link>
        </div>
      </div>
    </PageLayout>
  );
}

export function EditProfile() {
  const { user, setUser } = useAuthStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateProfile({
        full_name: fullName,
        phone: phone || undefined,
        city,
        state: stateName,
        avatar_url: avatarUrl || undefined,
      });
      if (user) {
        setUser({ ...user, ...updated });
      }
      toast.success('Profile updated');
      navigate('/profile');
    } catch {
      toast.error('Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageLayout>
      <div className="max-w-xl mx-auto px-5 py-12">
        <h1 className="font-display text-3xl text-charcoal mb-6">Edit Profile</h1>
        <form
          onSubmit={handleSubmit}
          className="bg-white p-7 rounded-card border border-taupe/25 space-y-4"
        >
          <Input
            label="Full Name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Input
            label="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
            <Input
              label="State"
              required
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
            />
          </div>
          <Input
            label="Avatar URL (Optional)"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
          />
          <div className="flex gap-3 pt-2">
            <Button type="submit" isLoading={saving}>
              Save Changes
            </Button>
            <Link to="/profile">
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </div>
    </PageLayout>
  );
}

export function Wishlist() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistService.list,
  });

  const removeMutation = useMutation({
    mutationFn: wishlistService.remove,
    onSuccess: () => {
      toast.success('Removed from wishlist');
      qc.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  return (
    <PageLayout>
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10">
        <h1 className="font-display text-3xl text-charcoal mb-6">Saved Pieces</h1>
        {isLoading ? (
          <Loader />
        ) : !data?.length ? (
          <p className="text-sm text-espresso/70">Your wishlist is empty.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {data.map((item) => (
              <ProductCard
                key={item._id}
                product={item.product_id}
                onToggleWishlist={(id) => removeMutation.mutate(id)}
              />
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}

export function MyRentals() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['my-rentals'],
    queryFn: rentalService.myRequests,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => rentalService.cancel(id, 'Cancelled by renter'),
    onSuccess: () => {
      toast.success('Rental request cancelled');
      qc.invalidateQueries({ queryKey: ['my-rentals'] });
    },
    onError: () => toast.error('Could not cancel rental'),
  });

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto px-5 py-10">
        <h1 className="font-display text-3xl text-charcoal mb-6">My Rental Requests</h1>
        {isLoading ? (
          <Loader />
        ) : !data?.length ? (
          <div className="bg-white p-8 rounded-card border border-taupe/25 text-center space-y-3">
            <p className="text-sm text-espresso/70">No rental requests yet.</p>
            <Link to="/explore">
              <Button size="sm">Explore Collection</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((r) => (
              <div
                key={r._id}
                className="bg-white p-5 rounded-card border border-taupe/25 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <Link
                    to={`/products/${r.product_id?._id}`}
                    className="font-medium text-charcoal hover:text-mocha"
                  >
                    {r.product_id?.title}
                  </Link>
                  <p className="text-xs text-espresso/70 mt-1">
                    {r.start_date.slice(0, 10)} to {r.end_date.slice(0, 10)} ({r.rental_days} days)
                  </p>
                  <p className="text-sm font-medium mt-1">Total: {formatINR(r.total_amount)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge>{r.status}</Badge>
                  {['REQUESTED', 'ACCEPTED', 'AWAITING_PAYMENT', 'CONFIRMED'].includes(r.status) && (
                    <Button
                      size="sm"
                      variant="secondary"
                      isLoading={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(r._id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}

export function Notifications() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: userService.getNotifications,
  });

  const markRead = useMutation({
    mutationFn: userService.markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto px-5 py-10">
        <h1 className="font-display text-3xl text-charcoal mb-6">Notifications</h1>
        {isLoading ? (
          <Loader />
        ) : !data?.length ? (
          <p className="text-sm text-espresso/70">No notifications.</p>
        ) : (
          <div className="space-y-3">
            {data.map((n) => (
              <div
                key={n._id}
                className={`p-4 rounded-card border ${
                  n.is_read ? 'bg-white border-taupe/20' : 'bg-champagne/40 border-mocha/40'
                } flex items-center justify-between`}
              >
                <div>
                  <p className="text-sm font-medium text-charcoal">{n.title}</p>
                  <p className="text-xs text-espresso/75 mt-0.5">{n.message}</p>
                </div>
                {!n.is_read && (
                  <Button size="sm" variant="text" onClick={() => markRead.mutate(n._id)}>
                    Mark read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}

export function HowItWorks() {
  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto px-5 py-14 space-y-6">
        <h1 className="font-display text-4xl text-charcoal">How Rentique Works</h1>
        <p className="text-base text-espresso/80 leading-relaxed">
          Rentique connects renters looking for occasion wear with individuals and boutiques
          monetizing their curated wardrobes.
        </p>
        <div className="space-y-4 text-sm text-espresso/80">
          <div className="bg-white p-6 rounded-card border border-taupe/25">
            <h2 className="font-display text-xl text-charcoal mb-1">Transparent Pricing</h2>
            <p>Daily rental rates, cleaning fees, and refundable security deposits are shown upfront.</p>
          </div>
          <div className="bg-white p-6 rounded-card border border-taupe/25">
            <h2 className="font-display text-xl text-charcoal mb-1">Verified Listers &amp; Real Photos</h2>
            <p>Listings require genuine photographs and explicit condition disclosures.</p>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
