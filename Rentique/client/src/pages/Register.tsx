import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { PageLayout } from '../components/layout/PageLayout';
import { connectSocket } from '../lib/socket';
import { authService } from '../services/apiServices';
import { useAuthStore } from '../store/authStore';

const registerSchema = z.object({
  full_name: z.string().min(2, 'Full name required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'Minimum 8 characters'),
  city: z.string().min(2, 'City required'),
  state: z.string().min(2, 'State required'),
  account_type: z.enum(['USER', 'INDIVIDUAL_LISTER', 'BUSINESS_LISTER']),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function Register() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { account_type: 'USER' },
  });

  const onSubmit = async (values: RegisterForm) => {
    try {
      const { user, accessToken } = await authService.register(values);
      setAuth(user, accessToken);
      connectSocket(accessToken);
      toast.success('Account created');
      navigate('/profile');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Registration failed';
      toast.error(msg);
    }
  };

  return (
    <PageLayout>
      <div className="max-w-lg mx-auto px-5 py-12">
        <div className="bg-white p-8 rounded-card border border-taupe/30 shadow-card">
          <h1 className="font-display text-3xl text-charcoal mb-2">Create Account</h1>
          <p className="text-sm text-espresso/70 mb-6">Rent or list fashion across India.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Full Name" error={errors.full_name?.message} {...register('full_name')} />
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <Input
              label="Password"
              type="password"
              error={errors.password?.message}
              {...register('password')}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="City" error={errors.city?.message} {...register('city')} />
              <Input label="State" error={errors.state?.message} {...register('state')} />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-espresso block mb-1.5">
                Account Type
              </label>
              <select
                {...register('account_type')}
                className="w-full h-11 px-3 bg-white border border-taupe rounded-btn text-sm"
              >
                <option value="USER">Renter</option>
                <option value="INDIVIDUAL_LISTER">Individual Lister</option>
                <option value="BUSINESS_LISTER">Boutique / Business Lister</option>
              </select>
            </div>
            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Create Account
            </Button>
          </form>

          <p className="text-sm text-espresso/75 mt-6 text-center">
            Already registered?{' '}
            <Link to="/login" className="text-mocha font-medium hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </PageLayout>
  );
}
