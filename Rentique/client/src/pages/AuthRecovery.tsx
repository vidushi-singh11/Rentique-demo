import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { PageLayout } from '../components/layout/PageLayout';
import { authService } from '../services/apiServices';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      if (res?.devResetToken) setDevToken(res.devResetToken);
      toast.success('If the email exists, a reset link has been sent');
    } catch {
      toast.error('Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className="max-w-md mx-auto px-5 py-14">
        <div className="bg-white p-8 rounded-card border border-taupe/30 shadow-card space-y-4">
          <h1 className="font-display text-3xl text-charcoal">Forgot Password</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Send Reset Token
            </Button>
          </form>
          {devToken && (
            <div className="p-3 bg-champagne/40 rounded-btn text-xs break-all">
              Dev Reset Token: <span className="font-mono">{devToken}</span>{' '}
              <Link className="text-mocha underline ml-1" to={`/reset-password?token=${devToken}`}>
                Reset now
              </Link>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.resetPassword({ token, password });
      toast.success('Password updated. Please sign in.');
      navigate('/login');
    } catch {
      toast.error('Invalid or expired reset token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className="max-w-md mx-auto px-5 py-14">
        <div className="bg-white p-8 rounded-card border border-taupe/30 shadow-card space-y-4">
          <h1 className="font-display text-3xl text-charcoal">Reset Password</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Reset Token" required value={token} onChange={(e) => setToken(e.target.value)} />
            <Input
              label="New Password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Update Password
            </Button>
          </form>
        </div>
      </div>
    </PageLayout>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.verifyEmail(token);
      toast.success('Email verified');
      navigate('/profile');
    } catch {
      toast.error('Invalid or expired verification token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className="max-w-md mx-auto px-5 py-14">
        <div className="bg-white p-8 rounded-card border border-taupe/30 shadow-card space-y-4">
          <h1 className="font-display text-3xl text-charcoal">Verify Email</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Verification Token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Verify Email
            </Button>
          </form>
        </div>
      </div>
    </PageLayout>
  );
}
