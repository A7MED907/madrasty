'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { brand } from '@/config/brand';
import Pushpin from '@/components/Pushpin';
import { downloadQrPdf, downloadQrPng } from '@/lib/qr-download';
import {
  ShieldCheck,
  Lock,
  User,
  LogOut,
  AlertTriangle,
  Calendar,
  Newspaper,
  School,
  Settings,
  Users,
  CheckCircle2,
  XCircle,
  Trash2,
  Ban,
  Clock,
  Printer,
  Plus,
  RefreshCw,
  ExternalLink,
  Loader2,
  FileText,
  Search,
  Filter,
  Check,
  Smartphone,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Edit,
  Download,
  FileDown,
  Crown,
  Heart,
} from 'lucide-react';
import { Post, SchoolClass, SchoolEvent, SchoolNews, BlockedDeviceInfo } from '@/types/database';

interface AdminPostItem extends Post {
  short_device_id?: string;
  phone_model?: string;
  device_can_post?: boolean;
}

interface AdminUser {
  id: string;
  username: string;
  role: string;
  created_at: string;
  isProtected?: boolean;
}

function format24hDateTime(dInput: string | Date): string {
  if (!dInput) return '';
  const d = new Date(dInput);
  return d.toLocaleString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function format24hTimeOnly(dInput: string | Date): string {
  if (!dInput) return '';
  const d = new Date(dInput);
  return d.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function AdminDashboardPage() {
  // Auth state
  const [adminUser, setAdminUser] = useState<{ id: string; username: string; role: 'owner' | 'admin' } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Dashboard active tab
  const [activeTab, setActiveTab] = useState<
    'posts' | 'queue' | 'blocked' | 'events' | 'news' | 'classes' | 'admins' | 'settings'
  >('posts');

  // Filter & Search states for posts table
  const [postSearch, setPostSearch] = useState('');
  const [postCategoryFilter, setPostCategoryFilter] = useState<string>('all');
  const [postStatusFilter, setPostStatusFilter] = useState<string>('all');

  // Data states
  const [posts, setPosts] = useState<AdminPostItem[]>([]);
  const [blockedDevices, setBlockedDevices] = useState<BlockedDeviceInfo[]>([]);
  const [blockedSearch, setBlockedSearch] = useState('');
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [newsList, setNewsList] = useState<SchoolNews[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [settings, setSettings] = useState<{ open: string; close: string; override: string }>({
    open: '07:00',
    close: '14:30',
    override: 'auto',
  });

  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Block Device Modal state
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [targetDeviceForBlock, setTargetDeviceForBlock] = useState<{
    id: string;
    studentName?: string | null;
    className?: string | null;
    userAgent?: string | null;
    existingReason?: string | null;
  } | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [blockSubmitting, setBlockSubmitting] = useState(false);

  // Modals state
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', description: '', startsAt: '', requirements: '', imageUrl: '' });

  // Edit Event state
  const [editingEvent, setEditingEvent] = useState<SchoolEvent | null>(null);
  const [editEventForm, setEditEventForm] = useState({ title: '', description: '', startsAt: '', requirements: '', imageUrl: '' });

  const [isNewsModalOpen, setIsNewsModalOpen] = useState(false);
  const [newsForm, setNewsForm] = useState({ title: '', body: '' });

  // Edit News state
  const [editingNews, setEditingNews] = useState<SchoolNews | null>(null);
  const [editNewsForm, setEditNewsForm] = useState({ title: '', body: '' });

  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [classForm, setClassForm] = useState({ code: '', name: '' });

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({ username: '', password: '' });

  // Verify auth session on mount
  useEffect(() => {
    fetch('/api/admin/me')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Not logged in');
      })
      .then((data) => {
        if (data.admin) setAdminUser(data.admin);
      })
      .catch(() => setAdminUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const loadData = useCallback(() => {
    if (!adminUser) return;
    setLoadingData(true);

    // Load Posts
    fetch('/api/admin/posts')
      .then((res) => res.json())
      .then((data) => {
        if (data.posts) setPosts(data.posts);
      })
      .catch((err) => console.error('Error loading posts:', err));

    // Load Events
    fetch('/api/admin/events')
      .then((res) => res.json())
      .then((data) => {
        if (data.events) setEvents(data.events);
      })
      .catch((err) => console.error('Error loading events:', err));

    // Load News
    fetch('/api/admin/news')
      .then((res) => res.json())
      .then((data) => {
        if (data.news) setNewsList(data.news);
      })
      .catch((err) => console.error('Error loading news:', err));

    // Load Classes
    fetch('/api/admin/classes')
      .then((res) => res.json())
      .then((data) => {
        if (data.classes) setClasses(data.classes);
      })
      .catch((err) => console.error('Error loading classes:', err));

    // Load Settings
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data.schoolHours) {
          setSettings({
            open: data.schoolHours.open || '07:00',
            close: data.schoolHours.close || '14:30',
            override: data.schoolHours.override || 'auto',
          });
        }
      })
      .catch((err) => console.error('Error loading settings:', err));

    // Load Blocked Devices
    fetch('/api/admin/devices')
      .then((res) => res.json())
      .then((data) => {
        if (data.devices) setBlockedDevices(data.devices);
      })
      .catch((err) => console.error('Error loading blocked devices:', err));

    // Load Admins (if owner)
    if (adminUser.role === 'owner') {
      fetch('/api/admin/admins')
        .then((res) => res.json())
        .then((data) => {
          if (data.admins) setAdminUsers(data.admins);
        })
        .catch((err) => console.error('Error loading admins:', err));
    }

    setLoadingData(false);
  }, [adminUser]);

  useEffect(() => {
    if (adminUser) {
      loadData();
    }
  }, [adminUser, loadData]);

  // Reload blocked devices list
  const loadBlockedDevices = useCallback(() => {
    fetch('/api/admin/devices')
      .then((res) => res.json())
      .then((data) => {
        if (data.devices) setBlockedDevices(data.devices);
      })
      .catch((err) => console.error('Error loading blocked devices:', err));
  }, []);

  // Filtered blocked devices
  const filteredBlockedDevices = useMemo(() => {
    if (!blockedSearch.trim()) return blockedDevices;
    const q = blockedSearch.toLowerCase().trim();
    return blockedDevices.filter(
      (d) =>
        (d.display_name && d.display_name.toLowerCase().includes(q)) ||
        (d.class_code && d.class_code.toLowerCase().includes(q)) ||
        (d.class_name && d.class_name.toLowerCase().includes(q)) ||
        (d.user_agent && d.user_agent.toLowerCase().includes(q)) ||
        (d.block_reason && d.block_reason.toLowerCase().includes(q)) ||
        d.short_id.toLowerCase().includes(q)
    );
  }, [blockedDevices, blockedSearch]);

  // Block Modal Handlers
  const openBlockModal = (device: {
    id: string;
    studentName?: string | null;
    className?: string | null;
    userAgent?: string | null;
    existingReason?: string | null;
  }) => {
    setTargetDeviceForBlock(device);
    setBlockReasonInput(device.existingReason || '');
    setIsBlockModalOpen(true);
  };

  const closeBlockModal = () => {
    setIsBlockModalOpen(false);
    setTargetDeviceForBlock(null);
    setBlockReasonInput('');
    setBlockSubmitting(false);
  };

  const handleConfirmBlockDevice = async (withReason: boolean) => {
    if (!targetDeviceForBlock) return;
    setBlockSubmitting(true);
    try {
      const reasonToSend = withReason ? blockReasonInput.trim().slice(0, 150) : null;
      const res = await fetch(`/api/admin/devices/${targetDeviceForBlock.id}/toggle-block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          canPost: false,
          reason: reasonToSend,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.device_id === targetDeviceForBlock.id ? { ...p, device_can_post: false } : p
          )
        );
        loadBlockedDevices();
        showFeedback(data.message || 'تم حظر الجهاز من النشر بنجاح');
        closeBlockModal();
      } else {
        showFeedback(data.error || 'فشل في حظر الجهاز');
      }
    } catch {
      showFeedback('حدث خطأ أثناء حظر الجهاز');
    } finally {
      setBlockSubmitting(false);
    }
  };

  const handleUnblockDevice = async (deviceId: string) => {
    try {
      const res = await fetch(`/api/admin/devices/${deviceId}/toggle-block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canPost: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) => (p.device_id === deviceId ? { ...p, device_can_post: true } : p))
        );
        setBlockedDevices((prev) => prev.filter((d) => d.id !== deviceId));
        showFeedback(data.message || 'تم رفع الحظر عن الجهاز بنجاح');
      } else {
        showFeedback(data.error || 'تعذر رفع الحظر عن الجهاز');
      }
    } catch {
      showFeedback('حدث خطأ أثناء رفع الحظر');
    }
  };

  const handleToggleBlockDevice = async (deviceId?: string | null) => {
    if (!deviceId) return;
    // If device is in blocked list, unblock it
    const isBlocked = blockedDevices.some((d) => d.id === deviceId);
    if (isBlocked) {
      await handleUnblockDevice(deviceId);
    } else {
      // Find info from posts
      const p = posts.find((post) => post.device_id === deviceId);
      openBlockModal({
        id: deviceId,
        studentName: p?.author_name,
        className: p?.class_code || p?.class_name,
        userAgent: p?.phone_model,
      });
    }
  };

  // Handle Login Submit
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });

      const data = await res.json();
      if (res.ok && data.admin) {
        setAdminUser(data.admin);
      } else {
        setLoginError(data.message || 'بيانات الدخول غير صحيحة.');
      }
    } catch {
      setLoginError('تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAdminUser(null);
  };

  // Quick Action feedback
  const showFeedback = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 3000);
  };

  // Post Actions
  const handleUpdateStatus = async (postId: string, status: 'published' | 'rejected') => {
    const res = await fetch(`/api/admin/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, status } : p)));
      showFeedback(status === 'published' ? 'تم اعتماد ونشر المشاركة بنجاح' : 'تم رفض المشاركة');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنشور نهائياً من قاعدة البيانات؟')) return;
    const res = await fetch(`/api/admin/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showFeedback('تم حذف المنشور بنجاح');
    }
  };



  // Edit Event handlers
  const openEditEvent = (ev: SchoolEvent) => {
    setEditingEvent(ev);
    let formattedDate = '';
    try {
      const d = new Date(ev.starts_at);
      formattedDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    } catch {
      formattedDate = ev.starts_at ? ev.starts_at.slice(0, 16) : '';
    }
    setEditEventForm({
      title: ev.title,
      description: ev.description,
      startsAt: formattedDate,
      requirements: ev.requirements || '',
      imageUrl: ev.image_url || '',
    });
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    try {
      const res = await fetch(`/api/admin/events/${editingEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editEventForm.title,
          description: editEventForm.description,
          startsAt: editEventForm.startsAt ? new Date(editEventForm.startsAt).toISOString() : editingEvent.starts_at,
          requirements: editEventForm.requirements || null,
          imageUrl: editEventForm.imageUrl || null,
        }),
      });
      if (res.ok) {
        setEditingEvent(null);
        loadData();
        showFeedback('تم حفظ تعديلات الفعالية بنجاح');
      } else {
        alert('فشل حفظ تعديلات الفعالية');
      }
    } catch (err) {
      console.error('Error updating event:', err);
    }
  };

  // Edit News handlers
  const openEditNews = (item: SchoolNews) => {
    setEditingNews(item);
    setEditNewsForm({
      title: item.title,
      body: item.body,
    });
  };

  const handleUpdateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews) return;
    try {
      const res = await fetch(`/api/admin/news/${editingNews.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editNewsForm),
      });
      if (res.ok) {
        setEditingNews(null);
        loadData();
        showFeedback('تم حفظ تعديلات البيان بنجاح');
      } else {
        alert('فشل حفظ تعديلات البيان');
      }
    } catch (err) {
      console.error('Error updating news:', err);
    }
  };

  // Toggle Post Resolved Status
  const handleTogglePostResolved = async (postId: string, nextResolved: boolean) => {
    try {
      const res = await fetch(`/api/admin/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved: nextResolved }),
      });
      if (res.ok) {
        const data = await res.json();
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, resolved_at: data.resolved_at } : p))
        );
        showFeedback(nextResolved ? 'تم تمييز المشاركة كـ "تم الحل"' : 'تم إلغاء حالة "تم الحل"');
      }
    } catch (err) {
      console.error('Error toggling post resolved status:', err);
    }
  };

  // Pending queue count
  const pendingPosts = useMemo(
    () => posts.filter((p) => p.status === 'pending_review'),
    [posts]
  );

  // Filtered posts for Table view
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      // Search filter
      if (postSearch.trim()) {
        const query = postSearch.trim().toLowerCase();
        const matchesAuthor = post.author_name?.toLowerCase().includes(query);
        const matchesBody = post.body?.toLowerCase().includes(query);
        const matchesClass = post.class_code?.toLowerCase().includes(query);
        const matchesDevice = post.short_device_id?.toLowerCase().includes(query);
        if (!matchesAuthor && !matchesBody && !matchesClass && !matchesDevice) {
          return false;
        }
      }

      // Category filter
      if (postCategoryFilter !== 'all' && post.category !== postCategoryFilter) {
        return false;
      }

      // Status filter
      if (postStatusFilter !== 'all' && post.status !== postStatusFilter) {
        return false;
      }

      return true;
    });
  }, [posts, postSearch, postCategoryFilter, postStatusFilter]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-[#6E6B63] gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-[#5B6B3A]" />
        <span className="font-display text-xl text-[#2B2A26]">جارٍ فتح لوحة الإدارة المدرسية...</span>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 1. ADMIN LOGIN SCREEN (Desktop-First Centered Card)
  // ---------------------------------------------------------------------------
  if (!adminUser) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center p-4 sm:p-8 select-none">
        <div className="relative w-full max-w-lg rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-8 sm:p-10 paper-shadow-lifted">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Pushpin color="olive" />
          </div>

          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5B6B3A] text-white shadow-md">
              <ShieldCheck className="h-9 w-9" />
            </div>
            <h1 className="font-display text-3xl text-[#2B2A26]">
              لوحة إدارة {brand.name}
            </h1>
            <p className="text-sm text-[#6E6B63] mt-1.5 font-medium">
              بوابة الدخول المخصصة لمديري ومشرفي اللوحة المدرسية
            </p>
          </div>

          {loginError && (
            <div className="mb-6 rounded-2xl border border-[#E0654B]/30 bg-[#FCECE6] p-4 text-xs font-semibold text-[#964028] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#E0654B]" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block font-display text-sm text-[#2B2A26] mb-1.5">
                اسم المستخدم
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#6E6B63]">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-2xl border border-[#2B2A26]/15 bg-[#F6F1E7]/50 py-3 pr-11 pl-4 text-sm text-[#2B2A26] focus:border-[#5B6B3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B6B3A]/20 transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-display text-sm text-[#2B2A26] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#6E6B63]">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-[#2B2A26]/15 bg-[#F6F1E7]/50 py-3 pr-11 pl-12 text-sm text-[#2B2A26] focus:border-[#5B6B3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B6B3A]/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#6E6B63] hover:text-[#2B2A26] transition-colors focus:outline-none"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#5B6B3A] py-3.5 text-base font-display text-white shadow-md hover:bg-[#47542C] transition active:scale-98 disabled:opacity-70"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>جارٍ التحقق...</span>
                </>
              ) : (
                <span>تسجيل الدخول إلى لوحة التحكم</span>
              )}
            </button>
          </form>

          <div className="mt-8 text-center border-t border-[#2B2A26]/10 pt-5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B6B3A] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>العودة للوحة الإعلانات المدرسية (شاشة الطلاب)</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. LOGGED-IN ADMIN DASHBOARD (DESKTOP FIRST)
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen w-full bg-[#F6F1E7] pb-24 text-[#2B2A26] select-text">
      {/* Toast Feedback */}
      {actionMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-[#5B6B3A]/40 bg-[#EFF6EC] px-6 py-3 text-sm font-bold text-[#446636] shadow-xl animate-in fade-in slide-in-from-top-4 duration-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#5B6B3A]" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TOP DESKTOP HEADER BAR                                               */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-40 w-full border-b border-[#2B2A26]/10 bg-white/85 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5">
          {/* Right Brand info */}
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B6B3A] text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-xl text-[#2B2A26] tracking-wide">
                  لوحة إدارة {brand.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5B6B3A]/15 px-2.5 py-0.5 text-xs font-bold text-[#5B6B3A]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{adminUser.role === 'owner' ? 'مالك النظام' : 'مشرف معتمد'}</span>
                </span>
                {settings.override === 'force_closed' ? (
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#E0654B]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E0654B]">
                    <span className="h-2 w-2 rounded-full bg-[#E0654B]" />
                    <span>النشر مغلق مؤقتاً</span>
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EFF6EC] px-2.5 py-0.5 text-[11px] font-bold text-[#446636]">
                    <span className="h-2 w-2 rounded-full bg-[#5B6B3A]" />
                    <span>لوحة النشر نشطة</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E6B63]">
                المسؤول الحالي: <strong className="text-[#2B2A26]">{adminUser.username}</strong>
              </p>
            </div>
          </div>

          {/* Left Actions */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={loadData}
              disabled={loadingData}
              className="flex items-center gap-2 rounded-xl border border-[#2B2A26]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#2B2A26] hover:bg-[#F6F1E7] transition active:scale-95 shadow-xs"
              title="تحديث البيانات فوراً"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin text-[#5B6B3A]' : ''}`} />
              <span className="hidden md:inline">تحديث</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-2 rounded-xl border border-[#2B2A26]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#2B2A26] hover:bg-[#F6F1E7] transition shadow-xs"
              title="فتح لوحة الطلاب في نافذة جديدة"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#5B6B3A]" />
              <span className="hidden md:inline">معاينة لوحة الطلاب</span>
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl bg-[#E0654B]/15 px-3.5 py-2 text-xs font-bold text-[#E0654B] hover:bg-[#E0654B]/25 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* MAIN DESKTOP CONTAINER                                               */}
      {/* ===================================================================== */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* ------------------------------------------------------------------- */}
        {/* DESKTOP KPI SUMMARY CARDS                                           */}
        {/* ------------------------------------------------------------------- */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Card 1: Total Posts */}
          <button
            onClick={() => {
              setActiveTab('posts');
              setPostStatusFilter('all');
            }}
            className="text-right rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow hover:border-[#5B6B3A]/40 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">إجمالي المشاركات</span>
              <FileText className="h-4 w-4 text-[#5B6B3A] group-hover:scale-110 transition" />
            </div>
            <div className="font-display text-3xl text-[#2B2A26]">{posts.length}</div>
            <div className="mt-2 text-[11px] text-[#6E6B63] flex gap-2">
              <span className="text-[#446636]">
                {posts.filter((p) => p.status === 'published').length} منشور
              </span>
              <span>•</span>
              <span className="text-[#964028]">
                {posts.filter((p) => p.status === 'rejected').length} مرفوض
              </span>
            </div>
          </button>

          {/* Card 2: Pending Review (AI Moderation Queue) */}
          <button
            onClick={() => setActiveTab('queue')}
            className={`text-right rounded-3xl border p-5 paper-shadow transition group cursor-pointer ${
              pendingPosts.length > 0
                ? 'border-[#E0654B]/50 bg-[#FFFDF9] ring-2 ring-[#E0654B]/20'
                : 'border-[#2B2A26]/10 bg-white/95'
            }`}
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">طابور المراجعة</span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  pendingPosts.length > 0
                    ? 'text-[#E0654B] animate-pulse'
                    : 'text-[#6E6B63]'
                }`}
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl text-[#2B2A26]">
                {pendingPosts.length}
              </span>
              {pendingPosts.length > 0 && (
                <span className="text-[10px] font-bold text-[#E0654B] bg-[#E0654B]/15 px-2 py-0.5 rounded-full">
                  يحتاج تدخلك
                </span>
              )}
            </div>
            <p className="mt-2 text-[11px] text-[#6E6B63]">
              موقوف بفعل الذكاء الاصطناعي
            </p>
          </button>

          {/* Card 3: Blocked Devices */}
          <button
            onClick={() => setActiveTab('blocked')}
            className={`text-right rounded-3xl border p-5 paper-shadow transition group cursor-pointer ${
              blockedDevices.length > 0
                ? 'border-[#E0654B]/40 bg-[#FFFDF9]'
                : 'border-[#2B2A26]/10 bg-white/95 hover:border-[#5B6B3A]/40'
            }`}
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">الأجهزة المحظورة</span>
              <Ban className={`h-4 w-4 ${blockedDevices.length > 0 ? 'text-[#E0654B]' : 'text-[#6E6B63]'} group-hover:scale-110 transition`} />
            </div>
            <div className="font-display text-3xl text-[#2B2A26]">{blockedDevices.length}</div>
            <p className="mt-2 text-[11px] text-[#6E6B63]">
              {blockedDevices.length > 0 ? 'أجهزة مقيدة من النشر' : 'لا توجد أجهزة مقيدة'}
            </p>
          </button>

          {/* Card 4: Classes & Posters */}
          <button
            onClick={() => setActiveTab('classes')}
            className="text-right rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow hover:border-[#5B6B3A]/40 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">الفصول والبوسترات</span>
              <School className="h-4 w-4 text-[#5B6B3A] group-hover:scale-110 transition" />
            </div>
            <div className="font-display text-3xl text-[#2B2A26]">{classes.length}</div>
            <p className="mt-2 text-[11px] text-[#5B6B3A] font-semibold">
              أكواد QR جاهزة للطباعة
            </p>
          </button>

          {/* Card 5: Events */}
          <button
            onClick={() => setActiveTab('events')}
            className="text-right rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow hover:border-[#5B6B3A]/40 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">الفعاليات المدرسية</span>
              <Calendar className="h-4 w-4 text-[#5B6B3A] group-hover:scale-110 transition" />
            </div>
            <div className="font-display text-3xl text-[#2B2A26]">{events.length}</div>
            <p className="mt-2 text-[11px] text-[#6E6B63]">أنشطة مجدولة للطلاب</p>
          </button>

          {/* Card 6: News */}
          <button
            onClick={() => setActiveTab('news')}
            className="text-right rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow hover:border-[#5B6B3A]/40 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between text-[#6E6B63] mb-2">
              <span className="text-xs font-bold">البيانات الرسمية</span>
              <Newspaper className="h-4 w-4 text-[#5B6B3A] group-hover:scale-110 transition" />
            </div>
            <div className="font-display text-3xl text-[#2B2A26]">{newsList.length}</div>
            <p className="mt-2 text-[11px] text-[#6E6B63]">أخبار الإدارة المعلنة</p>
          </button>
        </section>

        {/* ------------------------------------------------------------------- */}
        {/* DESKTOP NAVIGATION TABS (Expansive Pills Bar)                        */}
        {/* ------------------------------------------------------------------- */}
        <nav className="flex w-full items-center gap-2 border-b border-[#2B2A26]/10 pb-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'posts' as const, label: 'سجل المشاركات', icon: FileText, count: posts.length },
            {
              id: 'queue' as const,
              label: 'طابور المراجعة (AI)',
              icon: AlertTriangle,
              count: pendingPosts.length,
              alert: pendingPosts.length > 0,
            },
            {
              id: 'blocked' as const,
              label: 'الأجهزة المحظورة',
              icon: Ban,
              count: blockedDevices.length,
              alert: false,
            },
            { id: 'events' as const, label: 'الفعاليات', icon: Calendar, count: events.length },
            { id: 'news' as const, label: 'الأخبار الإدارية', icon: Newspaper, count: newsList.length },
            { id: 'classes' as const, label: 'الفصول وبوسترات QR', icon: School, count: classes.length },
            ...(adminUser.role === 'owner'
              ? [{ id: 'admins' as const, label: 'المشرفون (المالك)', icon: Users, count: adminUsers.length }]
              : []),
            { id: 'settings' as const, label: 'إعدادات المدرسة', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-display tracking-wide transition-all ${
                  isSelected
                    ? 'bg-[#5B6B3A] text-white shadow-md'
                    : 'border border-[#2B2A26]/10 bg-white/80 text-[#6E6B63] hover:border-[#5B6B3A]/30 hover:bg-white hover:text-[#2B2A26]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      tab.alert
                        ? 'bg-[#E0654B] text-white animate-pulse'
                        : isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#2B2A26]/8 text-[#6E6B63]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* =================================================================== */}
        {/* TAB 1: ALL POSTS (DESKTOP DATA TABLE WITH LIVE FILTERS)             */}
        {/* =================================================================== */}
        {activeTab === 'posts' && (
          <div className="space-y-5">
            {/* Desktop Filters Bar */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 rounded-3xl border border-[#2B2A26]/10 bg-white/90 p-5 paper-shadow">
              {/* Search input */}
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-[#6E6B63]" />
                <input
                  type="text"
                  value={postSearch}
                  onChange={(e) => setPostSearch(e.target.value)}
                  placeholder="بحث باسم الكاتب، الفصل، نص المنشور، أو معرّف الجهاز..."
                  className="w-full rounded-2xl border border-[#2B2A26]/15 bg-[#F6F1E7]/40 py-2.5 pr-10 pl-4 text-sm text-[#2B2A26] placeholder-[#6E6B63] focus:border-[#5B6B3A] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Category Filter */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-bold text-[#6E6B63]">الفئة:</span>
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'lost', label: 'مفقودات' },
                    { id: 'complaint', label: 'شكاوى' },
                    { id: 'suggestion', label: 'مقترحات' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setPostCategoryFilter(cat.id)}
                      className={`rounded-xl px-3 py-1.5 font-bold transition ${
                        postCategoryFilter === cat.id
                          ? 'bg-[#5B6B3A] text-white shadow-xs'
                          : 'bg-[#F6F1E7]/70 text-[#6E6B63] hover:bg-[#F6F1E7]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="hidden lg:block h-6 w-px bg-[#2B2A26]/10" />

                {/* Status Filter */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-bold text-[#6E6B63]">الحالة:</span>
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'published', label: 'منشور' },
                    { id: 'pending_review', label: 'قيد المراجعة' },
                    { id: 'rejected', label: 'مرفوض' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setPostStatusFilter(st.id)}
                      className={`rounded-xl px-3 py-1.5 font-bold transition ${
                        postStatusFilter === st.id
                          ? 'bg-[#2B2A26] text-white shadow-xs'
                          : 'bg-[#F6F1E7]/70 text-[#6E6B63] hover:bg-[#F6F1E7]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop Posts Table */}
            {filteredPosts.length === 0 ? (
              <div className="rounded-3xl border border-[#2B2A26]/10 bg-white/70 p-12 text-center paper-shadow">
                <FileText className="mx-auto mb-3 h-10 w-10 text-[#6E6B63]/40" />
                <h3 className="font-display text-lg text-[#2B2A26]">لا توجد مشاركات مطابقة للبحث</h3>
                <p className="text-xs text-[#6E6B63] mt-1">جرّب تغيير عبارة البحث أو الفلتر أعلاه.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white paper-shadow">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="border-b border-[#2B2A26]/10 bg-[#F6F1E7]/60 text-xs font-display text-[#6E6B63]">
                        <th className="py-4 px-5">الكاتب والفصل</th>
                        <th className="py-4 px-4">الفئة</th>
                        <th className="py-4 px-5 max-w-md">نص المنشور</th>
                        <th className="py-4 px-4">مواصفات الجهاز</th>
                        <th className="py-4 px-3 text-center">الإعجابات</th>
                        <th className="py-4 px-4 text-center">الحالة</th>
                        <th className="py-4 px-5 text-left">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2B2A26]/8 text-sm">
                      {filteredPosts.map((post) => (
                        <tr
                          key={post.id}
                          className="hover:bg-[#F6F1E7]/30 transition group"
                        >
                          {/* Author & Class */}
                          <td className="py-4 px-5">
                            <div className="font-bold text-[#2B2A26]">{post.author_name}</div>
                            {post.class_code && (
                              <span className="inline-block mt-0.5 rounded-md bg-[#5B6B3A]/10 px-2 py-0.5 text-xs font-bold text-[#5B6B3A]">
                                فصل {post.class_code}
                              </span>
                            )}
                          </td>

                          {/* Category Badge */}
                          <td className="py-4 px-4">
                            <span
                              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                                post.category === 'lost'
                                  ? 'bg-[#F9ECC7] text-[#8C5A0A]'
                                  : post.category === 'complaint'
                                  ? 'bg-[#FCECE6] text-[#964028]'
                                  : 'bg-[#EFF6EC] text-[#446636]'
                              }`}
                            >
                              {post.category === 'lost'
                                ? 'مفقودات'
                                : post.category === 'complaint'
                                ? 'شكوى'
                                : 'اقتراح'}
                            </span>
                          </td>

                          {/* Body text */}
                          <td className="py-4 px-5 max-w-md">
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#2B2A26]" title={post.body}>
                              {post.body}
                            </p>
                            <span className="text-[10px] text-[#6E6B63] block mt-1 font-mono">
                              {format24hDateTime(post.created_at)}
                            </span>
                          </td>

                          {/* Device Info */}
                          <td className="py-4 px-4 text-xs text-[#6E6B63]">
                            <div className="flex items-center gap-1 text-[#2B2A26] font-medium">
                              <Smartphone className="h-3.5 w-3.5 text-[#5B6B3A]" />
                              <span>{post.phone_model || 'جهاز غير محدد'}</span>
                            </div>
                            <span className="font-mono text-[10px] text-[#6E6B63] block mt-0.5">
                              #{post.short_device_id}
                            </span>
                          </td>

                          {/* Likes Count */}
                          <td className="py-4 px-3 text-center">
                            <span className="inline-flex items-center gap-1 justify-center font-bold text-xs text-[#E0654B] bg-[#E0654B]/10 px-2.5 py-1 rounded-xl">
                              <Heart className="h-3 w-3 fill-[#E0654B]" />
                              <span>{post.likes_count}</span>
                            </span>
                          </td>

                          {/* Status & Resolved */}
                          <td className="py-4 px-4 text-center">
                            <span
                              className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                                post.status === 'published'
                                  ? 'bg-[#EFF6EC] text-[#446636] border border-[#5B6B3A]/20'
                                  : post.status === 'pending_review'
                                  ? 'bg-[#FFF8DB] text-[#8C5A0A] border border-[#F3E5A5]'
                                  : 'bg-[#FCECE6] text-[#964028] border border-[#E0654B]/20'
                              }`}
                            >
                              {post.status === 'published'
                                ? 'منشور'
                                : post.status === 'pending_review'
                                ? 'قيد المراجعة'
                                : 'مرفوض'}
                            </span>
                            {post.resolved_at && (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#5B6B3A]/15 text-[#5B6B3A] border border-[#5B6B3A]/25 mt-1">
                                <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                                <span>تم الحل</span>
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-5 text-left">
                            <div className="flex items-center justify-end gap-2">
                              {/* Toggle Resolved */}
                              <button
                                onClick={() => handleTogglePostResolved(post.id, !post.resolved_at)}
                                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition shadow-xs ${
                                  post.resolved_at
                                    ? 'bg-[#5B6B3A] text-white hover:bg-[#47542C]'
                                    : 'bg-[#5B6B3A]/10 text-[#5B6B3A] hover:bg-[#5B6B3A]/20'
                                }`}
                                title="تغيير حالة حل المشاركة"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>{post.resolved_at ? 'إلغاء تم الحل' : 'تم الحل'}</span>
                              </button>

                              {/* Block/Unblock device */}
                              <button
                                onClick={() => handleToggleBlockDevice(post.device_id)}
                                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition shadow-xs ${
                                  post.device_can_post === false
                                    ? 'bg-[#5B6B3A]/15 text-[#5B6B3A] hover:bg-[#5B6B3A]/25'
                                    : 'bg-[#E0654B]/10 text-[#E0654B] hover:bg-[#E0654B]/20'
                                }`}
                                title="التحكم في صلاحية النشر لهذا الجهاز"
                              >
                                <Ban className="h-3.5 w-3.5" />
                                <span>{post.device_can_post === false ? 'فك الحظر' : 'حظر الجهاز'}</span>
                              </button>

                              {/* Delete Post */}
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="rounded-xl p-2 text-[#E0654B] hover:bg-[#E0654B]/15 transition"
                                title="حذف المنشور نهائياً"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: REVIEW QUEUE (AI Flagged Posts) - DESKTOP CARDS             */}
        {/* =================================================================== */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26]">
                  طابور المراجعة الإدارية والرقابة الذكية ({pendingPosts.length})
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  المشاركات المحتجزة آلياً بواسطة Gemini AI أو الفلتر المحلي بانتظار قرارك النهائي بالنشر أو الرفض.
                </p>
              </div>
            </div>

            {pendingPosts.length === 0 ? (
              <div className="rounded-3xl border border-[#5B6B3A]/30 bg-[#EFF6EC] p-12 text-center paper-shadow">
                <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#5B6B3A]" />
                <h3 className="font-display text-xl text-[#2B2A26]">طابور المراجعة خالٍ تماماً!</h3>
                <p className="text-sm text-[#446636] mt-1">
                  كافة المشاركات الجديدة تمت معالجتها واللوحة المدرسية نظيفة وآمنة.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {pendingPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col justify-between rounded-3xl border-2 border-[#D49228]/40 bg-[#FFFDF9] p-6 paper-shadow space-y-4"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-[#2B2A26]">
                              {post.author_name}
                            </span>
                            {post.class_code && (
                              <span className="rounded-md bg-[#5B6B3A]/10 px-2 py-0.5 text-xs font-bold text-[#5B6B3A]">
                                فصل {post.class_code}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6E6B63] mt-1 flex items-center gap-2">
                            <span className="flex items-center gap-1">
                              <Smartphone className="h-3 w-3 text-[#5B6B3A]" />
                              <span>{post.phone_model}</span>
                            </span>
                            <span>•</span>
                            <span className="font-mono">#{post.short_device_id}</span>
                            <span>•</span>
                            <span className="font-mono">{format24hTimeOnly(post.created_at)}</span>
                          </p>
                        </div>

                        <span className="rounded-full bg-[#FFF8DB] px-3 py-1 text-xs font-bold text-[#8C5A0A] border border-[#F3E5A5]">
                          موقوف للمراجعة
                        </span>
                      </div>

                      {/* Post Content */}
                      <div className="rounded-2xl border border-[#E0654B]/20 bg-[#FCECE6]/60 p-4 text-sm leading-relaxed text-[#2B2A26] font-medium">
                        {post.body}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#2B2A26]/10 flex-wrap">
                      <button
                        onClick={() => handleToggleBlockDevice(post.device_id)}
                        className="text-xs font-bold text-[#964028] hover:underline flex items-center gap-1"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>حظر هذا الجهاز</span>
                      </button>

                      <div className="flex items-center gap-2.5">
                        <button
                          onClick={() => handleUpdateStatus(post.id, 'rejected')}
                          className="flex items-center gap-1.5 rounded-xl border border-[#E0654B]/40 bg-white px-4 py-2 text-xs font-bold text-[#E0654B] hover:bg-[#FCECE6] transition active:scale-95 shadow-xs"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>رفض المنشور</span>
                        </button>

                        <button
                          onClick={() => handleUpdateStatus(post.id, 'published')}
                          className="flex items-center gap-1.5 rounded-xl bg-[#5B6B3A] px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-[#47542C] transition active:scale-95"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>اعتماد ونشر على الحائط</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB: BLOCKED DEVICES (NEW MANAGEMENT VIEW)                           */}
        {/* =================================================================== */}
        {activeTab === 'blocked' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26] flex items-center gap-2">
                  <span>الأجهزة المحظورة من النشر</span>
                  <span className="rounded-full bg-[#E0654B]/15 px-3 py-0.5 text-sm font-bold text-[#E0654B]">
                    {blockedDevices.length}
                  </span>
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  إدارة قائمة الأجهزة المقيدة، ومراجعة أسباب الحظر، وإلغاء الحظر بضغطة زر.
                </p>
              </div>

              <button
                onClick={loadBlockedDevices}
                className="flex items-center gap-2 rounded-2xl border border-[#2B2A26]/10 bg-white px-4 py-2.5 text-xs font-bold text-[#6E6B63] hover:text-[#2B2A26] hover:bg-[#F6F1E7]/50 transition shadow-xs"
              >
                <RefreshCw className="h-4 w-4" />
                <span>تحديث القائمة</span>
              </button>
            </div>

            {/* Live Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6B63]/60" />
                <input
                  type="text"
                  value={blockedSearch}
                  onChange={(e) => setBlockedSearch(e.target.value)}
                  placeholder="ابحث باسم الطالب، كود الفصل، اسم الجهاز، أو سبب الحظر..."
                  className="w-full rounded-2xl border border-[#2B2A26]/10 bg-white py-3 pr-11 pl-4 text-sm text-[#2B2A26] placeholder-[#6E6B63]/60 focus:border-[#5B6B3A] focus:outline-hidden paper-shadow"
                />
              </div>
            </div>

            {/* Blocked Devices Content */}
            {filteredBlockedDevices.length === 0 ? (
              <div className="rounded-3xl border border-[#2B2A26]/10 bg-white/70 p-12 text-center paper-shadow">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5B6B3A]/15 text-[#5B6B3A]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg text-[#2B2A26]">
                  {blockedSearch ? 'لا توجد أجهزة مطابقة للبحث' : 'لا توجد أجهزة محظورة حالياً'}
                </h3>
                <p className="text-xs text-[#6E6B63] mt-1 max-w-sm mx-auto">
                  {blockedSearch
                    ? 'جرّب كتابة كلمة بحث أخرى للوصول إلى الجهاز المطلوب.'
                    : 'جميع أجهزة الطلاب تمتلك صلاحية النشر، ولم يتم حظر أي جهاز.'}
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white paper-shadow">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="border-b border-[#2B2A26]/10 bg-[#F6F1E7]/60 text-xs font-display text-[#6E6B63]">
                        <th className="py-4 px-5">الطالب والفصل</th>
                        <th className="py-4 px-4">نوع الجهاز</th>
                        <th className="py-4 px-5">سبب الحظر الإداري</th>
                        <th className="py-4 px-4">تاريخ الحظر</th>
                        <th className="py-4 px-3 text-center">المشاركات</th>
                        <th className="py-4 px-5 text-left">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2B2A26]/8 text-sm">
                      {filteredBlockedDevices.map((device) => (
                        <tr key={device.id} className="hover:bg-[#F6F1E7]/30 transition group">
                          {/* Student & Class */}
                          <td className="py-4 px-5">
                            <div className="font-bold text-[#2B2A26]">
                              {device.display_name || 'طالب غير محدد'}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              {device.class_code ? (
                                <span className="inline-block rounded-md bg-[#5B6B3A]/10 px-2 py-0.5 text-xs font-bold text-[#5B6B3A]">
                                  فصل {device.class_code}
                                </span>
                              ) : (
                                <span className="text-[11px] text-[#6E6B63]">غير مربوط بفصل</span>
                              )}
                              {device.class_name && (
                                <span className="text-[11px] text-[#6E6B63] hidden sm:inline">
                                  ({device.class_name})
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Device user agent & short id */}
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-1.5 font-medium text-xs text-[#2B2A26]">
                              <Smartphone className="h-3.5 w-3.5 text-[#6E6B63]" />
                              <span>{device.user_agent}</span>
                            </div>
                            <span className="block text-[10px] text-[#6E6B63] font-mono mt-0.5">
                              ID: {device.short_id}
                            </span>
                          </td>

                          {/* Block Reason */}
                          <td className="py-4 px-5 max-w-sm">
                            {device.block_reason ? (
                              <div className="rounded-xl border border-[#E0654B]/20 bg-[#FCECE6]/60 p-2.5 text-xs font-medium text-[#964028] leading-relaxed break-words">
                                {device.block_reason}
                              </div>
                            ) : (
                              <span className="text-xs text-[#6E6B63] italic">
                                بدون سبب محدد (مخالفة عامة)
                              </span>
                            )}
                          </td>

                          {/* Blocked Date */}
                          <td className="py-4 px-4 text-xs text-[#6E6B63]">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              <span>
                                {device.blocked_at
                                  ? new Date(device.blocked_at).toLocaleDateString('ar-EG', {
                                      day: 'numeric',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'غير محدد'}
                              </span>
                            </div>
                          </td>

                          {/* Post count */}
                          <td className="py-4 px-3 text-center">
                            <span className="inline-block rounded-full bg-[#2B2A26]/5 px-2.5 py-1 text-xs font-bold text-[#2B2A26]">
                              {device.post_count || 0}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-5 text-left">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() =>
                                  openBlockModal({
                                    id: device.id,
                                    studentName: device.display_name,
                                    className: device.class_code || device.class_name,
                                    userAgent: device.user_agent,
                                    existingReason: device.block_reason,
                                  })
                                }
                                className="rounded-xl border border-[#2B2A26]/10 bg-white px-2.5 py-1.5 text-xs font-bold text-[#6E6B63] hover:text-[#2B2A26] hover:bg-[#F6F1E7] transition shadow-xs"
                                title="تعديل سبب الحظر"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => handleUnblockDevice(device.id)}
                                className="flex items-center gap-1.5 rounded-xl bg-[#5B6B3A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#4A582E] transition active:scale-95 shadow-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>إلغاء الحظر</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: EVENTS MANAGEMENT - DESKTOP 3-COL GRID                       */}
        {/* =================================================================== */}
        {activeTab === 'events' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26]">
                  الفعاليات والأنشطة المدرسية ({events.length})
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  إضافة وإدارة الفعاليات التي تظهر للطلاب في تبويب &quot;الفعاليات&quot;.
                </p>
              </div>

              <button
                onClick={() => setIsEventModalOpen(true)}
                className="flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-5 py-2.5 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة فعالية جديدة</span>
              </button>
            </div>

            {events.length === 0 ? (
              <div className="rounded-3xl border border-[#2B2A26]/10 bg-white/70 p-12 text-center paper-shadow">
                <Calendar className="mx-auto mb-3 h-10 w-10 text-[#6E6B63]/40" />
                <h3 className="font-display text-lg text-[#2B2A26]">لا توجد فعاليات مسجلة</h3>
                <p className="text-xs text-[#6E6B63] mt-1">اضغط على زر "إضافة فعالية جديدة" لإطلاق أول نشاط.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow space-y-4 hover:border-[#5B6B3A]/30 transition group"
                  >
                    <div>
                      {event.image_url ? (
                        <div className="relative mb-3 h-36 w-full overflow-hidden rounded-2xl bg-[#2B2A26]/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={event.image_url}
                            alt={event.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                      ) : (
                        <div className="mb-3 flex h-24 w-full items-center justify-center rounded-2xl bg-[#5B6B3A]/10 text-[#5B6B3A]">
                          <Calendar className="h-8 w-8 opacity-60" />
                        </div>
                      )}

                      <h3 className="font-display text-lg text-[#2B2A26]">{event.title}</h3>
                      <p className="text-xs text-[#6E6B63] mt-1 leading-relaxed line-clamp-3">
                        {event.description}
                      </p>

                      <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#5B6B3A]">
                        <Clock className="h-3.5 w-3.5" />
                        <span className="font-mono">{format24hDateTime(event.starts_at)}</span>
                      </div>

                      {event.requirements && (
                        <div className="mt-2 text-[11px] text-[#6E6B63] bg-[#F6F1E7]/70 p-2 rounded-xl">
                          <strong>المتطلبات:</strong> {event.requirements}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#2B2A26]/8">
                      <button
                        onClick={() => openEditEvent(event)}
                        className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#5B6B3A] hover:bg-[#5B6B3A]/15 transition"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        onClick={async () => {
                          if (!confirm('حذف هذه الفعالية نهائياً؟')) return;
                          await fetch(`/api/admin/events/${event.id}`, { method: 'DELETE' });
                          setEvents((prev) => prev.filter((e) => e.id !== event.id));
                          showFeedback('تم حذف الفعالية بنجاح');
                        }}
                        className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#E0654B] hover:bg-[#E0654B]/15 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: NEWS MANAGEMENT - DESKTOP 2-COL GRID                        */}
        {/* =================================================================== */}
        {activeTab === 'news' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26]">
                  الأخبار والبيانات الإدارية الرسمية ({newsList.length})
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  البيانات الرسمية من الإدارة المدرسية الموجهة لكافة الطلاب.
                </p>
              </div>

              <button
                onClick={() => setIsNewsModalOpen(true)}
                className="flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-5 py-2.5 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة بيان رسمي</span>
              </button>
            </div>

            {newsList.length === 0 ? (
              <div className="rounded-3xl border border-[#2B2A26]/10 bg-white/70 p-12 text-center paper-shadow">
                <Newspaper className="mx-auto mb-3 h-10 w-10 text-[#6E6B63]/40" />
                <h3 className="font-display text-lg text-[#2B2A26]">لا توجد بيانات منشورة بعد</h3>
                <p className="text-xs text-[#6E6B63] mt-1">انقر على "إضافة بيان رسمي" لكتابة أول إعلان.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {newsList.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-6 paper-shadow space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl text-[#2B2A26]">{item.title}</h3>
                        <span className="rounded-full bg-[#5B6B3A]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#5B6B3A]">
                          رسمي
                        </span>
                      </div>
                      <p className="text-sm text-[#6E6B63] mt-2 leading-relaxed whitespace-pre-wrap">
                        {item.body}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#2B2A26]/8 text-xs text-[#6E6B63]">
                      <span>{new Date(item.created_at).toLocaleDateString('ar-SA')}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditNews(item)}
                          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#5B6B3A] hover:bg-[#5B6B3A]/15 transition"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          <span>تعديل</span>
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm('حذف هذا البيان الإداري؟')) return;
                            await fetch(`/api/admin/news/${item.id}`, { method: 'DELETE' });
                            setNewsList((prev) => prev.filter((n) => n.id !== item.id));
                            showFeedback('تم حذف البيان بنجاح');
                          }}
                          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#E0654B] hover:bg-[#E0654B]/15 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 5: CLASSES & PRINT POSTERS - DESKTOP 4-COL GRID                 */}
        {/* =================================================================== */}
        {activeTab === 'classes' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26]">
                  الفصول وبوسترات الـ QR المدرسية ({classes.length})
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  توليد أكواد QR ذكية مخصصة لكل فصل وطباعة بوسترات ملونة بحجم A4 لتعليقها داخل الفصول.
                </p>
              </div>

              <button
                onClick={() => setIsClassModalOpen(true)}
                className="flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-5 py-2.5 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة فصل جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-5 paper-shadow space-y-4 hover:border-[#5B6B3A]/40 transition group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="flex h-12 w-14 items-center justify-center rounded-2xl bg-[#5B6B3A] text-white font-mono font-bold text-lg shadow-xs">
                        {cls.code}
                      </span>
                      <span className="rounded-full bg-[#F6F1E7] px-2.5 py-1 text-[11px] font-mono text-[#6E6B63]">
                        /?c={cls.code}
                      </span>
                    </div>

                    <h3 className="font-display text-lg text-[#2B2A26]">{cls.name}</h3>
                    <p className="text-xs text-[#6E6B63] mt-1">
                      مسجل في النظام وجاهز للملصق الورقي
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#2B2A26]/8">
                    <button
                      onClick={() => downloadQrPdf(cls.code)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#5B6B3A] py-2.5 text-xs font-bold text-white hover:bg-[#47542C] transition active:scale-95 shadow-xs cursor-pointer"
                      title="تحميل كود QR بصيغة PDF"
                    >
                      <FileDown className="h-4 w-4" />
                      <span>تحميل QR</span>
                    </button>
                    <button
                      onClick={() => downloadQrPng(cls.code)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#D49228]/15 py-2.5 text-xs font-bold text-[#8C5A0A] hover:bg-[#D49228]/25 transition active:scale-95 cursor-pointer"
                      title="تحميل كود QR بصيغة صورة PNG"
                    >
                      <Download className="h-4 w-4" />
                      <span>تحميل PNG</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 6: ADMINS (OWNER ONLY) - DESKTOP TABLE                         */}
        {/* =================================================================== */}
        {activeTab === 'admins' && adminUser.role === 'owner' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-[#2B2A26]">
                  إدارة المشرفين والمسؤولين ({adminUsers.length})
                </h2>
                <p className="text-sm text-[#6E6B63] mt-1">
                  صلاحية حصرية لمالك النظام لإنشاء وحذف حسابات المشرفين الإداريين.
                </p>
              </div>

              <button
                onClick={() => setIsAdminModalOpen(true)}
                className="flex items-center gap-2 rounded-2xl bg-[#5B6B3A] px-5 py-2.5 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة مشرف جديد</span>
              </button>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white paper-shadow">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#2B2A26]/10 bg-[#F6F1E7]/60 text-xs font-display text-[#6E6B63]">
                    <th className="py-4 px-6">المستخدم</th>
                    <th className="py-4 px-6">نوع الصلاحية</th>
                    <th className="py-4 px-6">تاريخ الإنشاء</th>
                    <th className="py-4 px-6 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B2A26]/8 text-sm">
                  {adminUsers.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F6F1E7]/30 transition">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B6B3A]/10 text-[#5B6B3A]">
                            <User className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-sm text-[#2B2A26] font-mono">
                            {a.username}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            a.role === 'owner'
                              ? 'bg-[#5B6B3A]/15 text-[#5B6B3A]'
                              : 'bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          {a.role === 'owner' ? 'مالك النظام (محمي)' : 'مشرف لوحة'}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-xs text-[#6E6B63]">
                        {new Date(a.created_at).toLocaleDateString('ar-SA')}
                      </td>

                      <td className="py-4 px-6 text-left">
                        {!a.isProtected && a.role !== 'owner' ? (
                          <button
                            onClick={async () => {
                              if (!confirm(`هل أنت متأكد من حذف حساب المشرف ${a.username}؟`)) return;
                              const res = await fetch(`/api/admin/admins/${a.id}`, { method: 'DELETE' });
                              if (res.ok) {
                                setAdminUsers((prev) => prev.filter((adm) => adm.id !== a.id));
                                showFeedback('تم حذف حساب المشرف بنجاح');
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#E0654B] hover:bg-[#E0654B]/15 transition cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>حذف الحساب</span>
                          </button>
                        ) : (
                          <span className="text-xs text-[#6E6B63] italic">غير قابل للحذف</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 7: SCHOOL SETTINGS - DESKTOP MULTI-COLUMN                       */}
        {/* =================================================================== */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl text-[#2B2A26]">
                إعدادات مواعيد المدرسة والتحكم في النشر
              </h2>
              <p className="text-sm text-[#6E6B63] mt-1">
                تحديد ساعات الدوام الرسمي أو فرض الإغلاق/الفتح الفوري للوحة الإعلانات المدرسية.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Working Hours Card */}
              <div className="rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-6 paper-shadow space-y-5">
                <div className="flex items-center gap-3">
                  <Clock className="h-6 w-6 text-[#5B6B3A]" />
                  <h3 className="font-display text-lg text-[#2B2A26]">مواعيد الدوام اليومي</h3>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block font-display text-sm text-[#2B2A26] mb-1.5">
                      موعد بدء الدوام (فتح النشر)
                    </label>
                    <input
                      type="time"
                      value={settings.open}
                      onChange={(e) => setSettings({ ...settings, open: e.target.value })}
                      className="w-full rounded-2xl border border-[#2B2A26]/15 bg-[#F6F1E7]/40 p-3 text-sm text-[#2B2A26] focus:border-[#5B6B3A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-display text-sm text-[#2B2A26] mb-1.5">
                      موعد انتهاء الدوام (إغلاق النشر)
                    </label>
                    <input
                      type="time"
                      value={settings.close}
                      onChange={(e) => setSettings({ ...settings, close: e.target.value })}
                      className="w-full rounded-2xl border border-[#2B2A26]/15 bg-[#F6F1E7]/40 p-3 text-sm text-[#2B2A26] focus:border-[#5B6B3A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Manual Override Card (2 cols on lg) */}
              <div className="lg:col-span-2 rounded-3xl border border-[#2B2A26]/10 bg-white/95 p-6 paper-shadow space-y-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <SlidersHorizontal className="h-6 w-6 text-[#5B6B3A]" />
                    <h3 className="font-display text-lg text-[#2B2A26]">التحكم اليدوي المباشر</h3>
                  </div>
                  <p className="text-xs text-[#6E6B63] mb-4">
                    يمكنك تجاوز التوقيت المجدول لفتح أو غلق اللوحة المدرسية يدوياً في حالات الإجازات أو الطوارئ:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {[
                      {
                        id: 'auto',
                        label: 'تلقائي حسب الدوام',
                        desc: `تفتح الساعة ${settings.open} وتغلق ${settings.close} (نظام 24 ساعة)`,
                      },
                      {
                        id: 'force_open',
                        label: 'متاح دائماً (24 ساعة)',
                        desc: 'اللوحة مفتوحة دائماً دون الالتزام بالساعات',
                      },
                      {
                        id: 'force_closed',
                        label: 'إغلاق مؤقت للنشر',
                        desc: 'منع الطلاب من نشر مواضيع جديدة حالياً',
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSettings({ ...settings, override: opt.id })}
                        className={`p-4 rounded-2xl border text-right transition cursor-pointer ${
                          settings.override === opt.id
                            ? 'border-[#5B6B3A] bg-[#EFF6EC] ring-2 ring-[#5B6B3A]/30 shadow-xs'
                            : 'border-[#2B2A26]/10 bg-white/70 hover:bg-white hover:border-[#2B2A26]/25'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-display text-sm font-bold text-[#2B2A26]">
                            {opt.label}
                          </span>
                          {settings.override === opt.id && (
                            <Check className="h-4 w-4 text-[#5B6B3A]" />
                          )}
                        </div>
                        <span className="text-xs text-[#6E6B63] leading-relaxed block">
                          {opt.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#2B2A26]/8 flex items-center justify-between">
                  <span className="text-xs text-[#6E6B63]">
                    يتم تطبيق التعديلات فوراً على أجهزة جميع الطلاب.
                  </span>
                  <button
                    onClick={async () => {
                      const res = await fetch('/api/admin/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(settings),
                      });
                      if (res.ok) {
                        showFeedback('تم حفظ إعدادات المدرسة ومواعيد النشر بنجاح');
                      }
                    }}
                    className="rounded-2xl bg-[#5B6B3A] px-8 py-3 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95 cursor-pointer"
                  >
                    حفظ وتطبيق الإعدادات
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* MODAL: BLOCK DEVICE WITH REASON                                      */}
      {/* ===================================================================== */}
      {isBlockModalOpen && targetDeviceForBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#FAF7F0] border border-[#2B2A26]/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-[#2B2A26]/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0654B]/15 text-[#E0654B]">
                  <Ban className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg text-[#2B2A26]">حظر جهاز من النشر</h3>
                  <p className="text-xs text-[#6E6B63]">سيتم تقييد صلاحية هذا الجهاز من إرسال مشاركات جديدة</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBlockModal}
                className="rounded-xl p-1.5 text-[#6E6B63] hover:bg-black/5 hover:text-[#2B2A26] transition"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            {/* Target Device Summary */}
            <div className="rounded-2xl border border-[#2B2A26]/10 bg-white/80 p-4 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#6E6B63]">اسم الطالب:</span>
                <span className="font-bold text-[#2B2A26]">{targetDeviceForBlock.studentName || 'غير مسجل'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#6E6B63]">الفصل الدراسي:</span>
                <span className="font-bold text-[#5B6B3A]">{targetDeviceForBlock.className || 'غير مسجل'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#6E6B63]">نوع وموديل الجهاز:</span>
                <span className="font-mono text-[#2B2A26]">{targetDeviceForBlock.userAgent || 'جهاز غير معروف'}</span>
              </div>
            </div>

            {/* Reason Textarea */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-[#2B2A26]">
                  سبب الحظر (يظهر للطالب عند محاولة النشر)
                </label>
                <span
                  className={`text-[11px] font-mono ${
                    blockReasonInput.length >= 140 ? 'text-[#E0654B] font-bold' : 'text-[#6E6B63]'
                  }`}
                >
                  {blockReasonInput.length} / 150 حرف
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={150}
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value.slice(0, 150))}
                placeholder="اكتب سبب الحظر هنا (اختياري - سيظهر للطالب في شاشة التقييد)..."
                className="w-full rounded-2xl border border-[#2B2A26]/15 bg-white p-3.5 text-sm text-[#2B2A26] placeholder-[#6E6B63]/60 focus:border-[#E0654B] focus:outline-hidden resize-none leading-relaxed"
              />
              <p className="text-[11px] text-[#6E6B63]">
                الحد الأقصى 150 حرفاً. في حال الحظر بدون سبب، ستظهر رسالة الضوابط المدرسية الافتراضية.
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row-reverse gap-2.5 pt-2 border-t border-[#2B2A26]/10">
              <button
                type="button"
                disabled={blockSubmitting || blockReasonInput.trim().length === 0}
                onClick={() => handleConfirmBlockDevice(true)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#E0654B] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#C9533B] transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {blockSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                <span>حظر مع ذكر السبب</span>
              </button>

              <button
                type="button"
                disabled={blockSubmitting}
                onClick={() => handleConfirmBlockDevice(false)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E0654B]/30 bg-white px-4 py-2.5 text-sm font-bold text-[#E0654B] hover:bg-[#FCECE6] transition disabled:opacity-40"
              >
                <span>حظر فقط (بدون سبب)</span>
              </button>

              <button
                type="button"
                disabled={blockSubmitting}
                onClick={closeBlockModal}
                className="min-h-[44px] rounded-2xl px-4 py-2.5 text-sm font-bold text-[#6E6B63] hover:bg-black/5 hover:text-[#2B2A26] transition"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE EVENT                                                   */}
      {/* ===================================================================== */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">إضافة فعالية مدرسية جديدة</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/events', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(eventForm),
                });
                if (res.ok) {
                  setIsEventModalOpen(false);
                  setEventForm({ title: '', description: '', startsAt: '', requirements: '', imageUrl: '' });
                  loadData();
                  showFeedback('تمت إضافة الفعالية بنجاح');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">عنوان الفعالية</label>
                <input
                  required
                  type="text"
                  placeholder="مثال: دوري كرة القدم المدرسي"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">الوصف والتفاصيل</label>
                <textarea
                  required
                  rows={3}
                  placeholder="اكتب نبذة عن الفعالية ومكان انعقادها..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6E6B63] mb-1">الموعد والتاريخ</label>
                  <input
                    required
                    type="datetime-local"
                    value={eventForm.startsAt}
                    onChange={(e) => setEventForm({ ...eventForm, startsAt: e.target.value })}
                    className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6E6B63] mb-1">المتطلبات (اختياري)</label>
                  <input
                    type="text"
                    placeholder="مثال: زي رياضي، موافقة ولي الأمر"
                    value={eventForm.requirements}
                    onChange={(e) => setEventForm({ ...eventForm, requirements: e.target.value })}
                    className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">رابط صورة الغلاف (اختياري)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={eventForm.imageUrl}
                  onChange={(e) => setEventForm({ ...eventForm, imageUrl: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  حفظ ونشر الفعالية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE NEWS                                                    */}
      {/* ===================================================================== */}
      {isNewsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">إضافة بيان إداري رسمي</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/news', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(newsForm),
                });
                if (res.ok) {
                  setIsNewsModalOpen(false);
                  setNewsForm({ title: '', body: '' });
                  loadData();
                  showFeedback('تم نشر البيان الرسمي بنجاح');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">عنوان البيان</label>
                <input
                  required
                  type="text"
                  placeholder="مثال: تعليمات هامة بشأن اختبارات منتصف الفصل"
                  value={newsForm.title}
                  onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">نص الإعلان والبيان</label>
                <textarea
                  required
                  rows={5}
                  placeholder="اكتب التفاصيل الكاملة للبيان الرسمي هنا..."
                  value={newsForm.body}
                  onChange={(e) => setNewsForm({ ...newsForm, body: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewsModalOpen(false)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  نشر البيان للطلاب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE CLASS                                                   */}
      {/* ===================================================================== */}
      {isClassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">إضافة فصل دراسي جديد</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/classes', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(classForm),
                });
                if (res.ok) {
                  setIsClassModalOpen(false);
                  setClassForm({ code: '', name: '' });
                  loadData();
                  showFeedback('تم تسجيل الفصل وتوليد كود الـ QR بنجاح');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">
                  رمز الفصل بالإنجليزية (فريد)
                </label>
                <input
                  required
                  type="text"
                  placeholder="2B أو 3A"
                  value={classForm.code}
                  onChange={(e) => setClassForm({ ...classForm, code: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">اسم الفصل باللغة العربية</label>
                <input
                  required
                  type="text"
                  placeholder="مثال: ثانية ثانوي - ب"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  حفظ وتوليد الـ QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE ADMIN (Owner Only)                                      */}
      {/* ===================================================================== */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">إضافة حساب مشرف إداري جديد</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/admins', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(adminForm),
                });
                const data = await res.json();
                if (res.ok) {
                  setIsAdminModalOpen(false);
                  setAdminForm({ username: '', password: '' });
                  loadData();
                  showFeedback('تم إنشاء حساب المشرف بنجاح');
                } else {
                  alert(data.message || 'فشل إنشاء الحساب');
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">اسم المستخدم</label>
                <input
                  required
                  type="text"
                  placeholder="حروف إنجليزية (مثال: supervisor1)"
                  value={adminForm.username}
                  onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">كلمة المرور المشفرة</label>
                <input
                  required
                  type="password"
                  placeholder="8 خانات على الأقل"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  إنشاء الحساب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: EDIT EVENT                                                     */}
      {/* ===================================================================== */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">تعديل الفعالية المدرسية</h3>
            <form onSubmit={handleUpdateEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">عنوان الفعالية</label>
                <input
                  required
                  type="text"
                  value={editEventForm.title}
                  onChange={(e) => setEditEventForm({ ...editEventForm, title: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">الوصف والتفاصيل</label>
                <textarea
                  required
                  rows={3}
                  value={editEventForm.description}
                  onChange={(e) => setEditEventForm({ ...editEventForm, description: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#6E6B63] mb-1">الموعد والتاريخ</label>
                  <input
                    required
                    type="datetime-local"
                    value={editEventForm.startsAt}
                    onChange={(e) => setEditEventForm({ ...editEventForm, startsAt: e.target.value })}
                    className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6E6B63] mb-1">المتطلبات (اختياري)</label>
                  <input
                    type="text"
                    value={editEventForm.requirements}
                    onChange={(e) => setEditEventForm({ ...editEventForm, requirements: e.target.value })}
                    className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">رابط صورة الغلاف (اختياري)</label>
                <input
                  type="url"
                  value={editEventForm.imageUrl}
                  onChange={(e) => setEditEventForm({ ...editEventForm, imageUrl: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: EDIT NEWS                                                      */}
      {/* ===================================================================== */}
      {editingNews && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-8 paper-shadow-lifted space-y-5">
            <h3 className="font-display text-2xl text-[#2B2A26]">تعديل البيان الإداري</h3>
            <form onSubmit={handleUpdateNews} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">عنوان البيان</label>
                <input
                  required
                  type="text"
                  value={editNewsForm.title}
                  onChange={(e) => setEditNewsForm({ ...editNewsForm, title: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#6E6B63] mb-1">نص الإعلان والبيان</label>
                <textarea
                  required
                  rows={5}
                  value={editNewsForm.body}
                  onChange={(e) => setEditNewsForm({ ...editNewsForm, body: e.target.value })}
                  className="w-full rounded-2xl border border-[#2B2A26]/15 p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingNews(null)}
                  className="rounded-2xl px-5 py-2.5 text-xs font-bold text-[#6E6B63] hover:bg-[#F6F1E7]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-[#5B6B3A] px-6 py-2.5 text-xs font-display text-white shadow-md hover:bg-[#47542C]"
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
