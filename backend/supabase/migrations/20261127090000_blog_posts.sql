-- «المدونة»: posts written from the dashboard (frontend/dashboard), by the same admins who already run it
-- (private.admins — see 20261016090000_admin_dashboard.sql). Everyone can read published posts (the website
-- shows them); only an admin can see drafts or write/edit/delete, all through the admin-only doors below.

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  content text not null check (char_length(content) between 1 and 20000),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index blog_posts_published_idx on public.blog_posts (published_at desc) where published;

alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
create policy "anyone can read published posts" on public.blog_posts
  for select to anon, authenticated using (published = true);

-- Every post, drafts included (the dashboard's post list)
create function public.admin_list_blog_posts()
returns table (
  id uuid, slug text, title text, excerpt text, content text,
  published boolean, published_at timestamptz, created_at timestamptz, updated_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select p.id, p.slug, p.title, p.excerpt, p.content, p.published, p.published_at, p.created_at, p.updated_at
    from public.blog_posts p
    order by p.created_at desc;
end;
$$;

-- Create (p.id null) or update (p.id set) a post; returns its id
create function public.admin_save_blog_post(p jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  target_id uuid := (p ->> 'id')::uuid;
begin
  perform private.require_admin();
  if target_id is null then
    insert into public.blog_posts (slug, title, excerpt, content)
    values (p ->> 'slug', p ->> 'title', coalesce(p ->> 'excerpt', ''), p ->> 'content')
    returning id into target_id;
  else
    update public.blog_posts set
      slug = p ->> 'slug',
      title = p ->> 'title',
      excerpt = coalesce(p ->> 'excerpt', ''),
      content = p ->> 'content',
      updated_at = now()
    where id = target_id;
  end if;
  return target_id;
end;
$$;

-- Publish or unpublish; the first time a post is published, stamp published_at (kept after unpublishing, for the date)
create function public.admin_set_blog_post_published(target uuid, published boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.blog_posts set
    published = admin_set_blog_post_published.published,
    published_at = case
      when admin_set_blog_post_published.published and published_at is null then now()
      else published_at
    end,
    updated_at = now()
  where id = target;
end;
$$;

create function public.admin_delete_blog_post(target uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.blog_posts where id = target;
end;
$$;

revoke all on function public.admin_list_blog_posts() from public, anon;
revoke all on function public.admin_save_blog_post(jsonb) from public, anon;
revoke all on function public.admin_set_blog_post_published(uuid, boolean) from public, anon;
revoke all on function public.admin_delete_blog_post(uuid) from public, anon;
grant execute on function public.admin_list_blog_posts() to authenticated;
grant execute on function public.admin_save_blog_post(jsonb) to authenticated;
grant execute on function public.admin_set_blog_post_published(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_blog_post(uuid) to authenticated;
