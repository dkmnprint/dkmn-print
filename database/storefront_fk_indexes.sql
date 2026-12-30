-- Add coverage for foreign key lookups without removing existing indexes or changing rows.
CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON public.order_items (product_id);
CREATE INDEX IF NOT EXISTS products_category_id_idx ON public.products (category_id);
