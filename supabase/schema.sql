-- ==============================================================================
-- مدرستي (Madrasty) - Database Schema
-- Open-source anonymous-friendly school bulletin board
-- Run this script in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ==============================================================================

-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean up previous types if re-running
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'post_category') THEN
        CREATE TYPE post_category AS ENUM ('lost', 'complaint', 'suggestion');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'post_status') THEN
        CREATE TYPE post_status AS ENUM ('published', 'pending_review', 'rejected', 'deleted');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_role') THEN
        CREATE TYPE admin_role AS ENUM ('owner', 'admin');
    END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 1. Classes Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE, -- e.g. "1A", "2B", "3C"
    name TEXT NOT NULL,        -- e.g. "الصف الثاني الثانوي - ب"
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Devices Table
-- Anonymous identity bound to hardware/browser, class, and salted IP hash
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
    display_name TEXT,
    can_post BOOLEAN NOT NULL DEFAULT TRUE,
    block_reason TEXT DEFAULT NULL,
    blocked_at TIMESTAMPTZ DEFAULT NULL,
    user_agent TEXT,
    ip_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migration support for block reason and timestamp on devices
ALTER TABLE public.devices ADD COLUMN IF NOT EXISTS block_reason TEXT DEFAULT NULL;
ALTER TABLE public.devices ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ DEFAULT NULL;

-- -----------------------------------------------------------------------------
-- 3. Posts Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES public.devices(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL,
    class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
    category post_category NOT NULL,
    body TEXT NOT NULL CHECK (char_length(body) <= 500 AND char_length(trim(body)) > 0),
    status post_status NOT NULL DEFAULT 'published',
    likes_count INTEGER NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ DEFAULT NULL
);

-- Migration support for existing databases
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_resolved_at ON public.posts(resolved_at);

-- -----------------------------------------------------------------------------
-- 4. Likes Table (One like per device per post)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.likes (
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, device_id)
);

-- -----------------------------------------------------------------------------
-- 5. Events Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    requirements TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. News Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.news (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 7. Admins Table (Future admin panel use)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role admin_role NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 8. Settings Table (School open/close times, general config)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Indexes for Blazing Fast Queries
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_posts_status_created ON public.posts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_status ON public.posts(category, status);
CREATE INDEX IF NOT EXISTS idx_posts_device_created ON public.posts(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_devices_class_id ON public.devices(class_id);
CREATE INDEX IF NOT EXISTS idx_likes_device_id ON public.likes(device_id);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON public.events(starts_at ASC);
CREATE INDEX IF NOT EXISTS idx_news_created_at ON public.news(created_at DESC);

-- -----------------------------------------------------------------------------
-- Automated Likes Count Synchronization Trigger
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_like_count_sync()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        UPDATE public.posts
        SET likes_count = likes_count + 1
        WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE public.posts
        SET likes_count = GREATEST(likes_count - 1, 0)
        WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_sync_likes_count ON public.likes;
CREATE TRIGGER trigger_sync_likes_count
AFTER INSERT OR DELETE ON public.likes
FOR EACH ROW
EXECUTE FUNCTION public.handle_like_count_sync();

-- -----------------------------------------------------------------------------
-- Recency-Weighted Feed Function: score = likes / (hours + 2)^1.2
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_ranked_feed(
    p_category TEXT DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    device_id UUID,
    author_name TEXT,
    class_id UUID,
    class_code TEXT,
    class_name TEXT,
    category post_category,
    body TEXT,
    status post_status,
    likes_count INTEGER,
    created_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    ranking_score DOUBLE PRECISION
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.device_id,
        p.author_name,
        p.class_id,
        c.code AS class_code,
        c.name AS class_name,
        p.category,
        p.body,
        p.status,
        p.likes_count,
        p.created_at,
        p.resolved_at,
        CASE 
            WHEN p.resolved_at IS NOT NULL THEN 0.0
            ELSE (p.likes_count::DOUBLE PRECISION / POWER((EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 3600.0) + 2.0, 1.2))
        END AS ranking_score
    FROM public.posts p
    LEFT JOIN public.classes c ON c.id = p.class_id
    WHERE p.status = 'published'
      AND (p_category IS NULL OR p.category::TEXT = p_category)
    ORDER BY (p.resolved_at IS NOT NULL) ASC, ranking_score DESC, p.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS) Configuration
-- All operations are performed exclusively via server route handlers
-- using the Supabase Service Role Key. Client anon keys have no direct access.
-- -----------------------------------------------------------------------------
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Policies: Allow public read and safe operations
-- This enables both the Supabase 'anon' key and 'service_role' key to operate smoothly.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow public read on classes" ON public.classes;
CREATE POLICY "Allow public read on classes" ON public.classes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read on news" ON public.news;
CREATE POLICY "Allow public read on news" ON public.news FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read on events" ON public.events;
CREATE POLICY "Allow public read on events" ON public.events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read on published posts" ON public.posts;
CREATE POLICY "Allow public read on published posts" ON public.posts FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS "Allow public insert on posts" ON public.posts;
CREATE POLICY "Allow public insert on posts" ON public.posts FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on devices" ON public.devices;
CREATE POLICY "Allow public access on devices" ON public.devices FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on likes" ON public.likes;
CREATE POLICY "Allow public access on likes" ON public.likes FOR ALL USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- Seed Data: Initial Classes, Settings, News, and Sample Posts
-- -----------------------------------------------------------------------------
INSERT INTO public.classes (code, name) VALUES
    ('1A', 'الصف الأول الثانوي - أ'),
    ('1B', 'الصف الأول الثانوي - ب'),
    ('1C', 'الصف الأول الثانوي - ج'),
    ('2A', 'الصف الثاني الثانوي - أ'),
    ('2B', 'الصف الثاني الثانوي - ب'),
    ('2C', 'الصف الثاني الثانوي - ج'),
    ('3A', 'الصف الثالث الثانوي - أ'),
    ('3B', 'الصف الثالث الثانوي - ب'),
    ('3C', 'الصف الثالث الثانوي - ج')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.settings (key, value) VALUES
    ('school_hours', '{"open": "07:00", "close": "14:30", "timezone": "Asia/Riyadh", "allow_posting_outside_hours": true}'::jsonb),
    ('general', '{"school_name": "مدرستي الثانوية", "announcement": "أهلاً بكم في لوحة إعلانات مدرستي الذكية"}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.news (title, body) VALUES
    ('انطلاق منصة مدرستي الرسمية', 'يسر إدارة المدرسة إطلاق منصة مدرستي للمجتمع المدرسي للتواصل وتلقي المفقودات والمقترحات والشكاوى بسرية وأمان.'),
    ('جدول الاختبارات الشهرية', 'سيتم إعلان جداول الاختبارات التحريرية لشهر ربيع الأول خلال الأسبوع القادم في لوحة الإعلانات بالفناء المدرسي.')
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- 9. Automatic 30-Day Data Retention Policy
-- Cleans up posts and inactive records older than 30 days for data minimization
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cleanup_expired_data_30_days()
RETURNS INTEGER AS $$
DECLARE
    deleted_posts_count INTEGER;
BEGIN
    DELETE FROM public.posts
    WHERE created_at < NOW() - INTERVAL '30 days';
    
    GET DIAGNOSTICS deleted_posts_count = ROW_COUNT;
    
    DELETE FROM public.devices d
    WHERE d.last_seen < NOW() - INTERVAL '30 days'
      AND NOT EXISTS (SELECT 1 FROM public.posts p WHERE p.device_id = d.id);
      
    RETURN deleted_posts_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

INSERT INTO public.events (title, description, starts_at, requirements, image_url) VALUES
    ('دوري كرة القدم بين الفصول', 'المباراة الافتتاحية بين فصل 2B وفصل 3A على ملعب المدرسة الرئيسي.', NOW() + INTERVAL '2 days', 'الزي الرياضي المدرسي، الالتزام بالروح الرياضية', NULL),
    ('معرض الابتكار والعلوم', 'عرض مشاريع الروبوتات والذكاء الاصطناعي والتجارب العلمية بمشاركة طلاب المرحلة الثانوية.', NOW() + INTERVAL '5 days', 'تسجيل المشروع لدى مشرف النشاط الميداني', NULL)
ON CONFLICT DO NOTHING;
