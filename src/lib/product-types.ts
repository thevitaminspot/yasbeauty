export type ProductCategory =
  | "lip-pigments"
  | "brow-pigments"
  | "aftercare"
  | "kits";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  /** Compare-at / slash price (₦). Shown struck through when above price. */
  wasPrice?: number;
  volume: string;
  /** Units left in stock for admin inventory. */
  stock: number;
  /** Whether the product is visible on the public storefront (defaults to true). */
  isActive?: boolean;
  tagline: string;
  description: string;
  image: string;
  images: string[];
  featured?: boolean;
  bestseller?: boolean;
  shade?: string;
  ingredients: string;
  usage: string;
  cautions: string[];
};
