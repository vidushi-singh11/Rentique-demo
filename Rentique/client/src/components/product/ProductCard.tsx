import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { formatINR } from '../../utils/currency';

interface ProductCardProps {
  product: Product;
  onToggleWishlist?: (productId: string) => void;
}

export function ProductCard({ product, onToggleWishlist }: ProductCardProps) {
  const primaryImage =
    product.images.find((img) => img.is_primary)?.image_url ||
    product.images[0]?.image_url ||
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600';

  const listerName =
    product.lister_id?.business_name || product.lister_id?.public_location || 'Verified Lister';

  return (
    <div className="group bg-white rounded-card border border-taupe/25 shadow-card overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[3/4] overflow-hidden bg-champagne/30">
        <Link to={`/products/${product._id}`}>
          <img
            src={primaryImage}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        {onToggleWishlist && (
          <button
            type="button"
            aria-label="Save to wishlist"
            onClick={() => onToggleWishlist(product._id)}
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 flex items-center justify-center text-espresso hover:text-mocha transition-colors"
          >
            <Heart size={16} strokeWidth={1.6} />
          </button>
        )}
      </div>

      <div className="p-4">
        <Link to={`/products/${product._id}`} className="block">
          <h3 className="font-sans text-[15px] font-medium text-charcoal truncate group-hover:text-mocha transition-colors">
            {product.title}
          </h3>
        </Link>
        <p className="text-xs text-espresso/65 mt-1 truncate">
          {listerName} · {product.city}
        </p>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="text-sm font-medium text-espresso">
            {formatINR(product.rental_price_per_day)}{' '}
            <span className="text-xs font-normal text-espresso/65">/ day</span>
          </span>
          <span className="text-[11px] uppercase tracking-wider text-mocha">
            Size {product.size}
          </span>
        </div>
      </div>
    </div>
  );
}
