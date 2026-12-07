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

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function Login() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    try {
      const { user, accessToken } = await authService.login(values);
      setAuth(user, accessToken);
      connectSocket(accessToken);
      toast.success('Welcome back');
      navigate('/');
    } catch {
      toast.error('Invalid email or password');
    }
  };

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto px-5 py-14 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        <div className="hidden md:block aspect-[3/4] rounded-modal overflow-hidden bg-champagne">
          <img
            src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800"
            alt="Rentique editorial"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="bg-white p-8 rounded-card border border-taupe/30 shadow-card">
          <h1 className="font-display text-3xl text-charcoal mb-2">Sign In</h1>
          <p className="text-sm text-espresso/70 mb-6">Access your rentals, wishlist, and listings.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <Input
              label="Password"
              type="password"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign In
            </Button>
          </form>

          <div className="mt-4 text-right">
            <Link to="/forgot-password" className="text-xs text-mocha hover:underline">
              Forgot password?
            </Link>
          </div>

          <p className="text-sm text-espresso/75 mt-6 text-center">
            New to Rentique?{' '}
            <Link to="/register" className="text-mocha font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PageLayout>
  );
}
