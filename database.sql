-- Run once in the Supabase SQL editor.
create table if not exists public.products (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  price       numeric(10,2) not null check (price >= 0),
  category    text not null default '' check (char_length(category) <= 50),
  updated_at  timestamptz not null default now()
);

-- No policies for anonymous users: the table is reachable only through the "api" Edge Function.
alter table public.products enable row level security;
grant select, insert, update, delete on public.products to service_role;

insert into public.products (name, description, price, category) values
  ('USB-C Hub 6-in-1', 'HDMI, three USB ports, card reader and power delivery', 149.00, 'Adapters'),
  ('Wireless Mouse', 'Silent 2.4 GHz mouse with adjustable DPI', 69.90, 'Peripherals'),
  ('Mechanical Keyboard', 'Compact 75% keyboard with brown switches', 279.00, 'Peripherals'),
  ('Laptop Stand', 'Foldable aluminium stand for 11 to 17 inch laptops', 119.00, 'Accessories'),
  ('GaN Charger 65W', 'Small charger with two USB-C ports and one USB-A port', 129.00, 'Power');
