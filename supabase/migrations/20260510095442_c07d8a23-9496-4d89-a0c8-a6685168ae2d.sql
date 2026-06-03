
-- Roles
create type public.app_role as enum ('admin', 'pharmacy', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  avatar_url text,
  is_pharmacy boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Pharmacies
create table public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  address text not null,
  city text not null default 'Mumbai',
  lat double precision not null,
  lng double precision not null,
  phone text,
  hours text default '24/7',
  rating numeric(2,1) default 4.5,
  emergency boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.pharmacies enable row level security;

-- Medicines
create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  generic_name text,
  manufacturer text,
  form text default 'tablet',
  strength text,
  mrp numeric(10,2) not null default 0,
  prescription_required boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.medicines enable row level security;

-- Inventory (per pharmacy)
create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  stock int not null default 0,
  price numeric(10,2) not null default 0,
  updated_at timestamptz not null default now(),
  unique (pharmacy_id, medicine_id)
);
alter table public.inventory enable row level security;

-- Prescriptions
create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  patient_name text,
  image_url text,
  extracted jsonb default '[]'::jsonb,
  status text not null default 'processed',
  created_at timestamptz not null default now()
);
alter table public.prescriptions enable row level security;

-- Orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pharmacy_id uuid references public.pharmacies(id) on delete set null,
  prescription_id uuid references public.prescriptions(id) on delete set null,
  items jsonb not null default '[]'::jsonb,
  total numeric(10,2) not null default 0,
  status text not null default 'reserved',
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;

-- ===== RLS =====
-- Profiles
create policy "profiles_self_read" on public.profiles for select using (auth.uid() = id);
create policy "profiles_self_upsert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_self_update" on public.profiles for update using (auth.uid() = id);

-- User roles (read self)
create policy "roles_self_read" on public.user_roles for select using (auth.uid() = user_id);

-- Pharmacies (public read, owner manage)
create policy "pharmacies_public_read" on public.pharmacies for select using (true);
create policy "pharmacies_owner_insert" on public.pharmacies for insert with check (auth.uid() = owner_id);
create policy "pharmacies_owner_update" on public.pharmacies for update using (auth.uid() = owner_id or public.has_role(auth.uid(), 'admin'));

-- Medicines (public read; admin manage)
create policy "medicines_public_read" on public.medicines for select using (true);
create policy "medicines_admin_write" on public.medicines for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Inventory (public read; pharmacy owner manages)
create policy "inventory_public_read" on public.inventory for select using (true);
create policy "inventory_pharmacy_manage" on public.inventory for all
  using (exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid()));

-- Prescriptions (user only)
create policy "rx_self_read" on public.prescriptions for select using (auth.uid() = user_id);
create policy "rx_self_insert" on public.prescriptions for insert with check (auth.uid() = user_id);
create policy "rx_self_update" on public.prescriptions for update using (auth.uid() = user_id);
create policy "rx_self_delete" on public.prescriptions for delete using (auth.uid() = user_id);

-- Orders (user reads own, pharmacy reads orders for its store)
create policy "orders_self_read" on public.orders for select using (
  auth.uid() = user_id
  or exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid())
);
create policy "orders_self_insert" on public.orders for insert with check (auth.uid() = user_id);
create policy "orders_update" on public.orders for update using (
  auth.uid() = user_id
  or exists (select 1 from public.pharmacies p where p.id = pharmacy_id and p.owner_id = auth.uid())
);

-- Auto-create profile + default role on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Storage bucket for prescriptions (private)
insert into storage.buckets (id, name, public) values ('prescriptions', 'prescriptions', false)
on conflict (id) do nothing;

create policy "rx_storage_self_read" on storage.objects for select
  using (bucket_id = 'prescriptions' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "rx_storage_self_insert" on storage.objects for insert
  with check (bucket_id = 'prescriptions' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "rx_storage_self_delete" on storage.objects for delete
  using (bucket_id = 'prescriptions' and auth.uid()::text = (storage.foldername(name))[1]);

-- ===== Seed demo data =====
insert into public.pharmacies (name, address, city, lat, lng, phone, hours, rating, emergency) values
  ('Apollo Pharmacy', '12 Linking Rd, Bandra West', 'Mumbai', 19.0596, 72.8295, '+91 22 1234 5678', '24/7', 4.8, true),
  ('MedPlus Andheri', '45 SV Rd, Andheri West', 'Mumbai', 19.1197, 72.8469, '+91 22 2345 6789', '8am-11pm', 4.6, false),
  ('Wellness Forever', '8 Hill Rd, Bandra West', 'Mumbai', 19.0544, 72.8255, '+91 22 3456 7890', '24/7', 4.7, true),
  ('1mg Pharmacy', '21 Turner Rd, Khar', 'Mumbai', 19.0708, 72.8350, '+91 22 4567 8901', '7am-12am', 4.5, false),
  ('Noble Chemists', '3 Pali Hill, Bandra', 'Mumbai', 19.0660, 72.8270, '+91 22 5678 9012', '9am-10pm', 4.4, false),
  ('Emergency Care Pharmacy', '99 SV Rd, Santacruz', 'Mumbai', 19.0830, 72.8410, '+91 22 6789 0123', '24/7', 4.9, true);

insert into public.medicines (name, generic_name, manufacturer, form, strength, mrp, prescription_required) values
  ('Crocin Advance', 'Paracetamol', 'GSK', 'tablet', '500mg', 35.00, false),
  ('Dolo 650', 'Paracetamol', 'Micro Labs', 'tablet', '650mg', 32.00, false),
  ('Augmentin 625', 'Amoxicillin + Clavulanic Acid', 'GSK', 'tablet', '625mg', 245.00, true),
  ('Azithral 500', 'Azithromycin', 'Alembic', 'tablet', '500mg', 110.00, true),
  ('Pan 40', 'Pantoprazole', 'Alkem', 'tablet', '40mg', 145.00, true),
  ('Telma 40', 'Telmisartan', 'Glenmark', 'tablet', '40mg', 168.00, true),
  ('Glycomet 500', 'Metformin', 'USV', 'tablet', '500mg', 22.00, true),
  ('Ecosprin 75', 'Aspirin', 'USV', 'tablet', '75mg', 12.00, false),
  ('Allegra 120', 'Fexofenadine', 'Sanofi', 'tablet', '120mg', 175.00, false),
  ('Montair LC', 'Montelukast + Levocetirizine', 'Cipla', 'tablet', '10mg', 195.00, true),
  ('Insulin Lantus', 'Insulin Glargine', 'Sanofi', 'injection', '100IU/mL', 1450.00, true),
  ('Asthalin Inhaler', 'Salbutamol', 'Cipla', 'inhaler', '100mcg', 130.00, true);

-- Inventory: each pharmacy stocks all medicines with slight price variation
insert into public.inventory (pharmacy_id, medicine_id, stock, price)
select
  p.id,
  m.id,
  (50 + (random() * 200)::int),
  round((m.mrp * (0.85 + random() * 0.2))::numeric, 2)
from public.pharmacies p cross join public.medicines m;
