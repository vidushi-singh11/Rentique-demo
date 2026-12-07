import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { connectSocket, disconnectSocket } from './lib/socket';
import { Explore } from './pages/Explore';
import { Home } from './pages/Home';
import { AddProduct, EditProduct, ListerDashboard } from './pages/ListerPages';
import { ForgotPassword, ResetPassword, VerifyEmail } from './pages/AuthRecovery';
import { Login } from './pages/Login';
import { ProductDetails } from './pages/ProductDetails';
import { Register } from './pages/Register';
import { EditProfile, HowItWorks, MyRentals, Notifications, Profile, Wishlist } from './pages/UserPages';
import { authService } from './services/apiServices';
import { useAuthStore } from './store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1 },
  },
});

let bootstrapPromise: Promise<{ user: Awaited<ReturnType<typeof authService.refreshAndMe>>['user']; accessToken: string }> | null = null;

function AuthBootstrap() {
  const { setAuth, clearAuth } = useAuthStore();

  useEffect(() => {
    if (!bootstrapPromise) {
      bootstrapPromise = authService.refreshAndMe().finally(() => {
        bootstrapPromise = null;
      });
    }

    bootstrapPromise
      .then(({ user, accessToken }) => {
        setAuth(user, accessToken);
        const socket = connectSocket(accessToken);
        socket.off('notification:new');
        socket.on('notification:new', (n: { title: string }) => {
          toast.info(n.title);
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        });
      })
      .catch(() => {
        clearAuth();
      });

    return () => {
      disconnectSocket();
    };
  }, [setAuth, clearAuth]);

  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthBootstrap />
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/my-rentals" element={<MyRentals />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['LISTER']} />}>
            <Route path="/lister/dashboard" element={<ListerDashboard />} />
            <Route path="/lister/products/new" element={<AddProduct />} />
            <Route path="/lister/products/:id/edit" element={<EditProduct />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
