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
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
} from 'lucide-react';
import { Post, SchoolClass, SchoolEvent, SchoolNews, BlockedDeviceInfo, PostCategory, PostStatus } from '@/types/database';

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


function CategoryPill({ category }: { category?: PostCategory | string }) {
  if (category === 'suggestion') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e5ecd3] text-[#44521f]">
        اقتراح
      </span>
    );
  }
  if (category === 'complaint') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fbe9e6] text-[#a8332a]">
        شكوى
      </span>
    );
  }
  if (category === 'lost') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fbefc8] text-[#8a6a0a]">
        مفقودات
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#efe9db] text-[#4a4a3e]">
      عام
    </span>
  );
}

function StatusPill({ status }: { status?: PostStatus | string }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e5ecd3] text-[#44521f]">
        منشور
      </span>
    );
  }
  if (status === 'pending_review') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fbefc8] text-[#8a6a0a]">
        قيد المراجعة
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f0e6e4] text-[#8a3a30]">
        مرفوض
      </span>
    );
  }
  return null;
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
    'overview' | 'posts' | 'queue' | 'blocked' | 'events' | 'news' | 'classes' | 'admins' | 'settings'
  >('overview');

  // Selected post for List + Detail view
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  // Sidebar responsive & collapse states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDetailView, setMobileDetailView] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('madrasty_admin_sidebar_collapsed');
      if (saved !== null) {
        setSidebarCollapsed(saved === 'true');
      }
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('madrasty_admin_sidebar_collapsed', String(next));
      }
      return next;
    });
  }, []);

  const switchTab = useCallback((tab: typeof activeTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setMobileDetailView(false);
  }, []);

  const handleNavClick = useCallback((tab: typeof activeTab) => {
    switchTab(tab);
    if (tab === 'posts') {
      setPostStatusFilter('all');
    }
  }, [switchTab]);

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

  // Counts and filtered arrays
  const pendingPosts = useMemo(
    () => posts.filter((p) => p.status === 'pending_review'),
    [posts]
  );
  const publishedPosts = useMemo(
    () => posts.filter((p) => p.status === 'published'),
    [posts]
  );
  const rejectedPosts = useMemo(
    () => posts.filter((p) => p.status === 'rejected'),
    [posts]
  );

  const categoryCounts = useMemo(() => {
    return {
      lost: posts.filter((p) => p.category === 'lost').length,
      complaint: posts.filter((p) => p.category === 'complaint').length,
      suggestion: posts.filter((p) => p.category === 'suggestion').length,
    };
  }, [posts]);

  // Memoized navigation groups for Desktop & Mobile sidebars
  const navGroups = useMemo(() => {
    return [
      {
        id: 'main',
        items: [
          {
            id: 'overview' as const,
            label: 'نظرة عامة',
            icon: SlidersHorizontal,
            count: undefined,
            isDanger: false,
          },
        ],
      },
      {
        id: 'posts_group',
        title: 'المشاركات',
        items: [
          {
            id: 'posts' as const,
            label: 'سجل المشاركات',
            icon: FileText,
            count: posts.length,
            isDanger: false,
          },
          {
            id: 'queue' as const,
            label: 'طابور المراجعة',
            icon: AlertTriangle,
            count: pendingPosts.length,
            isDanger: pendingPosts.length > 0,
          },
          {
            id: 'blocked' as const,
            label: 'الأجهزة المحظورة',
            icon: Ban,
            count: blockedDevices.length,
            isDanger: false,
          },
        ],
      },
      {
        id: 'content_group',
        title: 'المحتوى',
        items: [
          {
            id: 'events' as const,
            label: 'الفعاليات',
            icon: Calendar,
            count: events.length,
            isDanger: false,
          },
          {
            id: 'news' as const,
            label: 'الأخبار الإدارية',
            icon: Newspaper,
            count: newsList.length,
            isDanger: false,
          },
          {
            id: 'classes' as const,
            label: 'الفصول وبوسترات QR',
            icon: School,
            count: classes.length,
            isDanger: false,
          },
        ],
      },
      {
        id: 'system_group',
        title: 'النظام',
        items: [
          ...(adminUser?.role === 'owner'
            ? [
                {
                  id: 'admins' as const,
                  label: 'المشرفون',
                  icon: Users,
                  count: adminUsers.length,
                  isDanger: false,
                },
              ]
            : []),
          {
            id: 'settings' as const,
            label: 'إعدادات المدرسة',
            icon: Settings,
            count: undefined,
            isDanger: false,
          },
        ],
      },
    ];
  }, [
    posts.length,
    pendingPosts.length,
    blockedDevices.length,
    events.length,
    newsList.length,
    classes.length,
    adminUsers.length,
    adminUser?.role,
  ]);

  // Filtered posts for Table and List+Detail view
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      // Queue tab filter
      if (activeTab === 'queue' && post.status !== 'pending_review') {
        return false;
      }

      // Search matches author, class, text/body, device name and device id
      if (postSearch.trim()) {
        const query = postSearch.trim().toLowerCase();
        const matchesAuthor = post.author_name?.toLowerCase().includes(query);
        const matchesBody = post.body?.toLowerCase().includes(query);
        const matchesClass = (post.class_name || post.class_code || '').toLowerCase().includes(query);
        const matchesDeviceName = (post.phone_model || '').toLowerCase().includes(query);
        const matchesDeviceId = (post.short_device_id || post.device_id || '').toLowerCase().includes(query);
        if (!matchesAuthor && !matchesBody && !matchesClass && !matchesDeviceName && !matchesDeviceId) {
          return false;
        }
      }

      // Category filter
      if (postCategoryFilter !== 'all' && post.category !== postCategoryFilter) {
        return false;
      }

      // Status filter
      if (activeTab === 'posts' && postStatusFilter !== 'all' && post.status !== postStatusFilter) {
        return false;
      }

      return true;
    });
  }, [posts, postSearch, postCategoryFilter, postStatusFilter, activeTab]);

  const selectedPost = useMemo(() => {
    if (selectedPostId) {
      const found = filteredPosts.find((p) => p.id === selectedPostId);
      if (found) return found;
    }
    return filteredPosts.length > 0 ? filteredPosts[0] : null;
  }, [filteredPosts, selectedPostId]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f0e6] text-[#7a7767] gap-3" dir="rtl" lang="ar">
        <Loader2 className="h-9 w-9 animate-spin text-[#56672f]" strokeWidth={1.8} />
        <span className="text-base font-semibold text-[#26261f]">جارٍ فتح لوحة الإدارة المدرسية...</span>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 1. ADMIN LOGIN SCREEN
  // ---------------------------------------------------------------------------
  if (!adminUser) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center p-4 sm:p-8 select-none bg-[#f5f0e6]" dir="rtl" lang="ar">
        <div className="relative w-full max-w-lg rounded-2xl border border-[#e7e0d0] bg-white p-8 sm:p-10">
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#56672f] text-white">
              <ShieldCheck className="h-8 w-8" strokeWidth={1.8} />
            </div>
            <h1 className="text-2xl font-bold text-[#26261f]">
              لوحة إدارة {brand.name}
            </h1>
            <p className="text-sm text-[#7a7767] mt-1.5 font-medium">
              بوابة الدخول المخصصة لمديري ومشرفي اللوحة المدرسية
            </p>
          </div>

          {loginError && (
            <div className="mb-6 rounded-xl border border-[#f0c4be] bg-[#fbe9e6] p-3.5 text-xs font-semibold text-[#a8332a] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#c0392b]" strokeWidth={1.8} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#26261f] mb-1.5">
                اسم المستخدم
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#7a7767]">
                  <User className="h-4 w-4" strokeWidth={1.8} />
                </div>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-[10px] border border-[#e7e0d0] bg-white py-2.5 pr-10 pl-3 text-sm text-[#26261f] focus:outline-none focus:ring-2 focus:ring-[#56672f] focus:ring-offset-2 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#26261f] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#7a7767]">
                  <Lock className="h-4 w-4" strokeWidth={1.8} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-[10px] border border-[#e7e0d0] bg-white py-2.5 pr-10 pl-11 text-sm text-[#26261f] focus:outline-none focus:ring-2 focus:ring-[#56672f] focus:ring-offset-2 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#7a7767] hover:text-[#26261f] transition-colors focus:outline-none"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.8} /> : <Eye className="h-4 w-4" strokeWidth={1.8} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full flex items-center justify-center gap-2 rounded-[10px] bg-[#56672f] py-3 text-sm font-semibold text-white hover:bg-[#44521f] transition cursor-pointer disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-[#56672f] focus:ring-offset-2"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
                  <span>جارٍ التحقق...</span>
                </>
              ) : (
                <span>تسجيل الدخول إلى لوحة التحكم</span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center border-t border-[#efe9db] pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#56672f] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>العودة للوحة الإعلانات المدرسية (شاشة الطلاب)</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. LOGGED-IN ADMIN DASHBOARD
  // ---------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#f5f0e6] text-[#26261f] font-sans antialiased flex flex-col md:flex-row relative" dir="rtl" lang="ar">
      {/* Toast Feedback */}
      {actionMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-[#e7e0d0] bg-white px-5 py-2.5 text-sm font-semibold text-[#44521f] flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#56672f]" strokeWidth={1.8} />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOBILE TOP APP BAR (< md)                                             */}
      {/* ===================================================================== */}
      <div className="md:hidden sticky top-0 z-30 w-full bg-white border-b border-[#e7e0d0] px-3.5 py-2.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="فتح القائمة الرئيسية"
            className="w-9 h-9 rounded-xl bg-[#f5f0e6] text-[#26261f] flex items-center justify-center cursor-pointer border-0 active:scale-95 transition-transform"
          >
            <Menu className="w-5 h-5" strokeWidth={2} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#56672f] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight text-[#26261f]">لوحة مدرستي</h2>
              <p className="text-[10px] text-[#7a7767] leading-none mt-0.5">
                {adminUser?.username || 'admin'} · {adminUser?.role === 'owner' ? 'مالك النظام' : 'مشرف'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {pendingPosts.length > 0 && (
            <button
              type="button"
              onClick={() => handleNavClick('queue')}
              className="h-8 px-2.5 rounded-full bg-[#c0392b] text-white text-xs font-bold flex items-center gap-1.5 animate-pulse cursor-pointer border-0"
              title="طابور المراجعة"
            >
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{pendingPosts.length}</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            disabled={loadingData}
            aria-label="تحديث البيانات"
            className="w-9 h-9 rounded-xl border border-[#e7e0d0] bg-white text-[#26261f] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin text-[#56672f]' : ''}`} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE DRAWER BACKDROP & ASIDE (< md)                                  */}
      {/* ===================================================================== */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-50 w-[290px] max-w-[85vw] bg-white shadow-2xl p-5 flex flex-col gap-1 overflow-y-auto md:hidden transition-transform duration-200 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Drawer Brand + Close Button */}
        <div className="flex items-center justify-between pb-4 border-b border-[#efe9db]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#56672f] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight text-[#26261f]">لوحة إدارة مدرستي</h2>
              <p className="text-xs text-[#7a7767] mt-0.5">
                {adminUser?.username || 'admin'} · {adminUser?.role === 'owner' ? 'مالك النظام' : 'مشرف معتمد'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="w-9 h-9 rounded-xl text-[#7a7767] hover:text-[#26261f] hover:bg-[#f5f0e6] flex items-center justify-center transition-colors cursor-pointer border-0"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Drawer Nav Items */}
        <nav className="flex flex-col gap-0.5 mt-3 flex-1">
          {navGroups.map((group) => (
            <React.Fragment key={group.id}>
              {group.title && (
                <div className="text-[11px] font-bold text-[#9a9684] px-3 pt-3.5 pb-1.5 select-none">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-sm text-start transition-colors cursor-pointer border-0 outline-none ${
                      isActive
                        ? 'bg-[#e8edd9] text-[#44521f] font-bold'
                        : 'bg-transparent text-[#4a4a3e] hover:bg-[#f5f0e6]/60'
                    }`}
                  >
                    <IconComponent className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.count !== undefined && (
                      <span
                        className={`ms-auto text-xs min-w-[20px] text-center px-1.5 py-px rounded-full ${
                          item.isDanger
                            ? 'bg-[#c0392b] text-white font-bold'
                            : 'text-[#7a7767] bg-[#f5f0e6]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        {/* Drawer Footer */}
        <div className="mt-auto pt-4 flex flex-col gap-1.5 border-t border-[#efe9db]">
          <div className="flex items-center gap-2 px-3 py-1 text-xs text-[#44521f]">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                settings.override === 'force_closed' ? 'bg-[#c0392b]' : 'bg-[#56672f]'
              }`}
            />
            <span>
              {settings.override === 'force_closed' ? 'النشر مغلق مؤقتاً' : 'لوحة النشر نشطة'}
            </span>
          </div>

          <Link
            href="/"
            target="_blank"
            onClick={() => setMobileMenuOpen(false)}
            className="h-9 px-3 bg-white border border-[#e7e0d0] rounded-[10px] text-[13px] text-[#26261f] flex items-center gap-2.5 hover:bg-[#f5f0e6]/50 transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-[#56672f] shrink-0" strokeWidth={1.8} />
            <span>معاينة لوحة الطلاب</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              loadData();
              setMobileMenuOpen(false);
            }}
            className="h-9 px-3 bg-white border border-[#e7e0d0] rounded-[10px] text-[13px] text-[#26261f] flex items-center gap-2.5 hover:bg-[#f5f0e6]/50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span>تحديث البيانات</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="h-9 px-3 bg-transparent border-0 text-[13px] text-[#c0392b] flex items-center gap-2.5 hover:bg-[#fbe9e6]/50 rounded-[10px] transition-colors cursor-pointer text-start"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* DESKTOP SIDEBAR (Collapsible: Minimal Icons vs Extended Full)         */}
      {/* ===================================================================== */}
      <aside
        className={`hidden md:flex flex-col bg-white border-inline-end border-[#e7e0d0] p-4 py-5 transition-all duration-200 ease-in-out shrink-0 select-none ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[252px]'
        }`}
      >
        {/* 1) Brand Block + Collapse/Expand Toggle */}
        <div className={`flex items-center pb-4 border-b border-[#efe9db] ${sidebarCollapsed ? 'flex-col gap-2' : 'justify-between px-1'}`}>
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#56672f] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <h2 className="text-base font-bold leading-[1.3] text-[#26261f] truncate">لوحة إدارة مدرستي</h2>
                <p className="text-xs text-[#7a7767] truncate">
                  {adminUser?.username || 'admin'} · {adminUser?.role === 'owner' ? 'مالك النظام' : 'مشرف معتمد'}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'توسيع القائمة الجانبية' : 'تصغير القائمة (أيقونات فقط)'}
            aria-label={sidebarCollapsed ? 'توسيع القائمة الجانبية' : 'تصغير القائمة'}
            className="w-8 h-8 rounded-lg text-[#7a7767] hover:text-[#26261f] hover:bg-[#f5f0e6] flex items-center justify-center transition-colors cursor-pointer border-0 shrink-0"
          >
            {sidebarCollapsed ? (
              <ChevronLeft className="w-5 h-5" strokeWidth={1.8} />
            ) : (
              <ChevronRight className="w-5 h-5" strokeWidth={1.8} />
            )}
          </button>
        </div>

        {/* 2) Navigation Items */}
        <nav className="flex flex-col gap-0.5 mt-3 flex-1 overflow-y-auto overflow-x-hidden">
          {navGroups.map((group) => (
            <React.Fragment key={group.id}>
              {group.title && (
                sidebarCollapsed ? (
                  <div className="w-8 mx-auto my-2 border-t border-[#efe9db]" />
                ) : (
                  <div className="text-[11px] font-bold text-[#9a9684] px-3 pt-3.5 pb-1.5 select-none">
                    {group.title}
                  </div>
                )
              )}
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    title={sidebarCollapsed ? `${item.label}${item.count !== undefined ? ` (${item.count})` : ''}` : undefined}
                    className={`relative w-full flex items-center gap-2.5 rounded-[10px] text-sm text-start transition-colors cursor-pointer border-0 outline-none focus:ring-2 focus:ring-[#56672f] focus:ring-offset-2 ${
                      sidebarCollapsed ? 'justify-center h-10 px-0' : 'px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-[#e8edd9] text-[#44521f] font-bold'
                        : 'bg-transparent text-[#4a4a3e] hover:bg-[#f5f0e6]/60'
                    }`}
                  >
                    <IconComponent className="w-[18px] h-[18px] shrink-0" strokeWidth={1.8} />
                    {!sidebarCollapsed && (
                      <>
                        <span className="truncate">{item.label}</span>
                        {item.count !== undefined && (
                          <span
                            className={`ms-auto text-xs min-w-[20px] text-center px-1.5 py-px rounded-full ${
                              item.isDanger
                                ? 'bg-[#c0392b] text-white font-bold'
                                : 'text-[#7a7767] bg-[#f5f0e6]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </>
                    )}
                    {sidebarCollapsed && item.isDanger && (
                      <span className="absolute -top-1 -right-1 text-[10px] min-w-[18px] h-[18px] px-1 rounded-full bg-[#c0392b] text-white font-bold flex items-center justify-center animate-pulse">
                        {item.count}
                      </span>
                    )}
                    {sidebarCollapsed && !item.isDanger && item.count !== undefined && item.count > 0 && (
                      <span className="absolute -top-1 -right-1 text-[9px] min-w-[14px] h-[14px] px-0.5 rounded-full text-[#7a7767] bg-[#f5f0e6] flex items-center justify-center border border-[#e7e0d0]">
                        {item.count > 99 ? '99+' : item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        {/* 3) Desktop Footer */}
        <div className="mt-auto pt-4 flex flex-col gap-1.5 border-t border-[#efe9db]">
          {/* Status line */}
          <div
            className={`flex items-center gap-2 text-xs text-[#44521f] ${
              sidebarCollapsed ? 'justify-center py-1' : 'px-3 py-1'
            }`}
            title={settings.override === 'force_closed' ? 'النشر مغلق مؤقتاً' : 'لوحة النشر نشطة'}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                settings.override === 'force_closed' ? 'bg-[#c0392b]' : 'bg-[#56672f]'
              }`}
            />
            {!sidebarCollapsed && (
              <span className="truncate">
                {settings.override === 'force_closed' ? 'النشر مغلق مؤقتاً' : 'لوحة النشر نشطة'}
              </span>
            )}
          </div>

          {/* معاينة لوحة الطلاب */}
          <Link
            href="/"
            target="_blank"
            title={sidebarCollapsed ? 'معاينة لوحة الطلاب' : undefined}
            className={`h-9 bg-white border border-[#e7e0d0] rounded-[10px] text-[13px] text-[#26261f] flex items-center gap-2.5 hover:bg-[#f5f0e6]/50 transition-colors focus:ring-2 focus:ring-[#56672f] ${
              sidebarCollapsed ? 'justify-center px-0' : 'px-3'
            }`}
          >
            <ExternalLink className="w-4 h-4 text-[#56672f] shrink-0" strokeWidth={1.8} />
            {!sidebarCollapsed && <span>معاينة لوحة الطلاب</span>}
          </Link>

          {/* تحديث */}
          <button
            type="button"
            onClick={loadData}
            disabled={loadingData}
            title={sidebarCollapsed ? 'تحديث البيانات' : undefined}
            className={`h-9 bg-white border border-[#e7e0d0] rounded-[10px] text-[13px] text-[#26261f] flex items-center gap-2.5 hover:bg-[#f5f0e6]/50 transition-colors cursor-pointer focus:ring-2 focus:ring-[#56672f] ${
              sidebarCollapsed ? 'justify-center px-0' : 'px-3'
            }`}
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${loadingData ? 'animate-spin text-[#56672f]' : ''}`}
              strokeWidth={1.8}
            />
            {!sidebarCollapsed && <span>تحديث</span>}
          </button>

          {/* خروج */}
          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? 'تسجيل الخروج' : undefined}
            className={`h-9 bg-transparent border-0 text-[13px] text-[#c0392b] flex items-center gap-2.5 hover:bg-[#fbe9e6]/50 rounded-[10px] transition-colors cursor-pointer focus:ring-2 focus:ring-[#c0392b] ${
              sidebarCollapsed ? 'justify-center px-0' : 'px-3 text-start'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            {!sidebarCollapsed && <span>خروج</span>}
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR (< md)                                   */}
      {/* ===================================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#e7e0d0] px-2 py-1.5 flex items-center justify-around shadow-lg">
        {/* 1. Overview */}
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl transition-colors cursor-pointer border-0 bg-transparent ${
            activeTab === 'overview' ? 'text-[#56672f] font-bold' : 'text-[#7a7767]'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" strokeWidth={activeTab === 'overview' ? 2.2 : 1.8} />
          <span className="text-[11px]">نظرة عامة</span>
        </button>

        {/* 2. Posts */}
        <button
          type="button"
          onClick={() => handleNavClick('posts')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl transition-colors cursor-pointer border-0 bg-transparent relative ${
            activeTab === 'posts' ? 'text-[#56672f] font-bold' : 'text-[#7a7767]'
          }`}
        >
          <FileText className="w-5 h-5" strokeWidth={activeTab === 'posts' ? 2.2 : 1.8} />
          <span className="text-[11px]">المشاركات</span>
        </button>

        {/* 3. Review Queue */}
        <button
          type="button"
          onClick={() => handleNavClick('queue')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl transition-colors cursor-pointer border-0 bg-transparent relative ${
            activeTab === 'queue' ? 'text-[#56672f] font-bold' : 'text-[#7a7767]'
          }`}
        >
          <div className="relative">
            <AlertTriangle className="w-5 h-5" strokeWidth={activeTab === 'queue' ? 2.2 : 1.8} />
            {pendingPosts.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#c0392b] text-white text-[10px] font-bold flex items-center justify-center">
                {pendingPosts.length}
              </span>
            )}
          </div>
          <span className="text-[11px]">المراجعة</span>
        </button>

        {/* 4. More (Opens Drawer) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl transition-colors cursor-pointer border-0 bg-transparent ${
            ['blocked', 'events', 'news', 'classes', 'admins', 'settings'].includes(activeTab)
              ? 'text-[#56672f] font-bold'
              : 'text-[#7a7767]'
          }`}
        >
          <Menu className="w-5 h-5" strokeWidth={1.8} />
          <span className="text-[11px]">المزيد</span>
        </button>
      </nav>

      {/* ===================================================================== */}
      {/* MAIN CONTENT AREA                                                     */}
      {/* ===================================================================== */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-7 pb-24 md:pb-7 flex flex-col gap-[18px]">
        {/* Unified Page Header for Overview, Posts, Queue */}
        {(activeTab === 'overview' || activeTab === 'posts' || activeTab === 'queue') && (
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold leading-[1.3] text-[#26261f]">
                {activeTab === 'overview' && 'نظرة عامة'}
                {activeTab === 'posts' && 'سجل المشاركات'}
                {activeTab === 'queue' && 'طابور المراجعة'}
              </h1>
              <p className="text-[13px] text-[#7a7767] mt-1">
                {activeTab === 'overview' && 'ملخص سريع لما يحتاج انتباهك'}
                {activeTab === 'posts' && 'إدارة وتصفية جميع مشاركات الطلاب والتحكم بحالتها'}
                {activeTab === 'queue' && 'المشاركات المعلّقة التي تحتاج قرار الإدارة لنشرها أو رفضها'}
              </p>
            </div>

            {/* Header Search Input */}
            <div className="h-11 bg-white border border-[#e7e0d0] rounded-xl px-3 w-full sm:w-auto sm:flex-[0_1_340px] min-w-[220px] flex items-center gap-2 shadow-xs">
              <Search className="w-[18px] h-[18px] text-[#7a7767] shrink-0" strokeWidth={1.8} />
              <input
                type="text"
                value={postSearch}
                onChange={(e) => {
                  setPostSearch(e.target.value);
                  if (activeTab === 'overview') setActiveTab('posts');
                }}
                placeholder="ابحث بالاسم، الفصل، النص، أو الجهاز..."
                className="w-full bg-transparent border-0 outline-none text-sm text-[#26261f] placeholder:text-[#9a9684]"
              />
              {postSearch && (
                <button
                  type="button"
                  onClick={() => setPostSearch('')}
                  className="text-[#9a9684] hover:text-[#26261f] text-xs cursor-pointer"
                >
                  مسح
                </button>
              )}
            </div>
          </header>
        )}

        {/* =================================================================== */}
        {/* OVERVIEW PAGE                                                       */}
        {/* =================================================================== */}
        {activeTab === 'overview' && (
          <div className="flex flex-col gap-[18px]">
            {/* A) Numbers Strip */}
            <section className="flex flex-wrap gap-px bg-[#e7e0d0] border border-[#e7e0d0] rounded-2xl overflow-hidden shadow-xs">
              {/* Cell 1: Total posts */}
              <button
                type="button"
                onClick={() => {
                  switchTab('posts');
                  setPostStatusFilter('all');
                  setPostCategoryFilter('all');
                }}
                className="flex-[1_1_150px] sm:flex-[1_1_200px] bg-white p-4 sm:p-5 px-4 sm:px-[22px] flex flex-col gap-1 text-start cursor-pointer border-0 outline-none hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-[13px] text-[#7a7767]">إجمالي المشاركات</span>
                <span className="text-3xl sm:text-4xl font-bold leading-[1.1] text-[#26261f]">
                  {posts.length}
                </span>
                <span className="text-[11px] sm:text-xs text-[#9a9684]">
                  {publishedPosts.length} منشورة · {rejectedPosts.length} مرفوضة
                </span>
              </button>

              {/* Cell 2: Review queue */}
              <button
                type="button"
                onClick={() => switchTab('queue')}
                className="flex-[1_1_150px] sm:flex-[1_1_200px] bg-white p-4 sm:p-5 px-4 sm:px-[22px] flex flex-col gap-1 text-start cursor-pointer border-0 outline-none hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-[13px] text-[#7a7767]">طابور المراجعة</span>
                <span
                  className={`text-3xl sm:text-4xl font-bold leading-[1.1] ${
                    pendingPosts.length > 0 ? 'text-[#c0392b]' : 'text-[#26261f]'
                  }`}
                >
                  {pendingPosts.length}
                </span>
                <span className="text-[11px] sm:text-xs text-[#9a9684]">
                  {pendingPosts.length > 0 ? 'تحتاج قرارك' : 'لا شيء معلّق'}
                </span>
              </button>

              {/* Cell 3: Blocked devices */}
              <button
                type="button"
                onClick={() => switchTab('blocked')}
                className="flex-[1_1_150px] sm:flex-[1_1_200px] bg-white p-4 sm:p-5 px-4 sm:px-[22px] flex flex-col gap-1 text-start cursor-pointer border-0 outline-none hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-[13px] text-[#7a7767]">الأجهزة المحظورة</span>
                <span
                  className={`text-3xl sm:text-4xl font-bold leading-[1.1] ${
                    blockedDevices.length > 0 ? 'text-[#c0392b]' : 'text-[#26261f]'
                  }`}
                >
                  {blockedDevices.length}
                </span>
                <span className="text-[11px] sm:text-xs text-[#9a9684]">مقيدة من النشر</span>
              </button>

              {/* Cell 4: Classes & QR */}
              <button
                type="button"
                onClick={() => switchTab('classes')}
                className="flex-[1_1_150px] sm:flex-[1_1_200px] bg-white p-4 sm:p-5 px-4 sm:px-[22px] flex flex-col gap-1 text-start cursor-pointer border-0 outline-none hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-[13px] text-[#7a7767]">الفصول وبوسترات QR</span>
                <span className="text-3xl sm:text-4xl font-bold leading-[1.1] text-[#26261f]">
                  {classes.length}
                </span>
                <span className="text-[11px] sm:text-xs text-[#9a9684]">أكواد جاهزة للطباعة</span>
              </button>
            </section>

            {/* B) Two Columns */}
            <section className="flex flex-wrap gap-[18px] items-stretch">
              {/* B1: بانتظار قرارك */}
              <div className="flex-[1.6_1_440px] bg-white border border-[#e7e0d0] rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 px-5 border-b border-[#efe9db] flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#26261f]">بانتظار قرارك</h2>
                  <span className="text-xs text-[#7a7767]">
                    {pendingPosts.length} مشاركات
                  </span>
                </div>

                {pendingPosts.length === 0 ? (
                  <div className="p-14 text-center text-sm text-[#7a7767]">
                    لا شيء بانتظار قرارك
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-[#efe9db]">
                    {pendingPosts.slice(0, 6).map((post) => (
                      <div key={post.id} className="p-4.5 px-5 flex flex-col gap-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CategoryPill category={post.category} />
                          <span className="text-[15px] font-bold text-[#26261f]">
                            {post.author_name}
                          </span>
                          <span className="text-xs text-[#7a7767]">
                            فصل {post.class_name || post.class_code || 'عام'}
                          </span>
                          <span className="ms-auto text-xs text-[#9a9684]">
                            {format24hDateTime(post.created_at)} · {post.phone_model || 'جهاز مدرسي'}
                          </span>
                        </div>

                        <div className="bg-[#f5f0e6] rounded-[10px] p-3 px-3.5 text-[15px] leading-[1.7] text-[#26261f]">
                          {post.body}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(post.id, 'published')}
                            className="h-9 px-3.5 bg-[#56672f] hover:bg-[#44521f] text-white text-[13px] font-semibold rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                          >
                            <Check className="w-[15px] h-[15px]" strokeWidth={2} />
                            <span>اعتماد ونشر</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(post.id, 'rejected')}
                            className="h-9 px-3.5 bg-[#f0e6e4] hover:bg-[#e7d5d2] text-[#8a3a30] text-[13px] font-semibold rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                          >
                            <XCircle className="w-[15px] h-[15px]" strokeWidth={1.8} />
                            <span>رفض</span>
                          </button>

                          {post.device_can_post === false ? (
                            <button
                              type="button"
                              onClick={() => post.device_id && handleUnblockDevice(post.device_id)}
                              className="h-9 px-3.5 bg-white border border-[#d8d0bc] text-[#26261f] text-[13px] font-semibold rounded-[10px] hover:bg-[#f5f0e6] transition-colors cursor-pointer"
                            >
                              فك الحظر
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                post.device_id &&
                                openBlockModal({
                                  id: post.device_id,
                                  studentName: post.author_name,
                                  className: post.class_name || post.class_code,
                                  userAgent: post.phone_model,
                                })
                              }
                              className="h-9 px-3.5 bg-[#fbe9e6] border border-[#f0c4be] text-[#a8332a] text-[13px] font-semibold rounded-[10px] hover:bg-[#f8d7d2] transition-colors cursor-pointer"
                            >
                              حظر الجهاز
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPostId(post.id);
                              setActiveTab('posts');
                            }}
                            className="ms-auto text-[13px] font-semibold text-[#44521f] hover:underline bg-transparent border-0 cursor-pointer"
                          >
                            فتح التفاصيل
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* B2: Right column */}
              <div className="flex-[1_1_300px] flex flex-col gap-[18px]">
                {/* Card 1: المشاركات حسب الفئة */}
                <div className="bg-white border border-[#e7e0d0] rounded-2xl p-4.5 px-5 flex flex-col gap-3.5">
                  <h2 className="text-base font-bold text-[#26261f]">المشاركات حسب الفئة</h2>

                  <div className="flex flex-col gap-3">
                    {/* مفقودات */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('posts');
                        setPostCategoryFilter('lost');
                        setPostStatusFilter('all');
                      }}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#8a6a0a] transition-colors">مفقودات</span>
                        <span className="font-bold text-[#26261f]">{categoryCounts.lost}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#d9a21b] rounded-full transition-all duration-300"
                          style={{ width: `${(categoryCounts.lost / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>

                    {/* شكاوى */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('posts');
                        setPostCategoryFilter('complaint');
                        setPostStatusFilter('all');
                      }}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#c0392b] transition-colors">شكاوى</span>
                        <span className="font-bold text-[#26261f]">{categoryCounts.complaint}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#c0392b] rounded-full transition-all duration-300"
                          style={{ width: `${(categoryCounts.complaint / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>

                    {/* مقترحات */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('posts');
                        setPostCategoryFilter('suggestion');
                        setPostStatusFilter('all');
                      }}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#56672f] transition-colors">مقترحات</span>
                        <span className="font-bold text-[#26261f]">{categoryCounts.suggestion}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#56672f] rounded-full transition-all duration-300"
                          style={{ width: `${(categoryCounts.suggestion / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Card 2: المشاركات حسب الحالة */}
                <div className="bg-white border border-[#e7e0d0] rounded-2xl p-4.5 px-5 flex flex-col gap-3.5">
                  <h2 className="text-base font-bold text-[#26261f]">المشاركات حسب الحالة</h2>

                  <div className="flex flex-col gap-3">
                    {/* منشور */}
                    <button
                      type="button"
                      onClick={() => {
                        switchTab('posts');
                        setPostStatusFilter('published');
                        setPostCategoryFilter('all');
                      }}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#44521f] transition-colors">منشور</span>
                        <span className="font-bold text-[#26261f]">{publishedPosts.length}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#56672f] rounded-full transition-all duration-300"
                          style={{ width: `${(publishedPosts.length / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>

                    {/* قيد المراجعة */}
                    <button
                      type="button"
                      onClick={() => switchTab('queue')}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#8a6a0a] transition-colors">قيد المراجعة</span>
                        <span className="font-bold text-[#26261f]">{pendingPosts.length}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#d9a21b] rounded-full transition-all duration-300"
                          style={{ width: `${(pendingPosts.length / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>

                    {/* مرفوض */}
                    <button
                      type="button"
                      onClick={() => {
                        switchTab('posts');
                        setPostStatusFilter('rejected');
                        setPostCategoryFilter('all');
                      }}
                      className="w-full text-start bg-transparent border-0 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[13px] mb-1">
                        <span className="text-[#26261f] group-hover:text-[#c0392b] transition-colors">مرفوض</span>
                        <span className="font-bold text-[#26261f]">{rejectedPosts.length}</span>
                      </div>
                      <div className="h-2 w-full bg-[#efe9db] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#c0392b] rounded-full transition-all duration-300"
                          style={{ width: `${(rejectedPosts.length / (posts.length || 1)) * 100}%` }}
                        />
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* C) Content Strip */}
            <section className="flex flex-wrap gap-px bg-[#e7e0d0] border border-[#e7e0d0] rounded-2xl overflow-hidden shadow-xs">
              <button
                type="button"
                onClick={() => switchTab('events')}
                className="flex-[1_1_140px] sm:flex-[1_1_180px] bg-white p-3.5 sm:p-4 px-4 sm:px-5 flex items-center justify-between border-0 cursor-pointer hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-[#26261f]">الفعاليات</span>
                <span className="text-xs sm:text-[13px] text-[#7a7767]">{events.length}</span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('news')}
                className="flex-[1_1_140px] sm:flex-[1_1_180px] bg-white p-3.5 sm:p-4 px-4 sm:px-5 flex items-center justify-between border-0 cursor-pointer hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-[#26261f]">الأخبار الإدارية</span>
                <span className="text-xs sm:text-[13px] text-[#7a7767]">{newsList.length}</span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('classes')}
                className="flex-[1_1_140px] sm:flex-[1_1_180px] bg-white p-3.5 sm:p-4 px-4 sm:px-5 flex items-center justify-between border-0 cursor-pointer hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-[#26261f]">الفصول وبوسترات QR</span>
                <span className="text-xs sm:text-[13px] text-[#7a7767]">{classes.length}</span>
              </button>

              {adminUser?.role === 'owner' && (
                <button
                  type="button"
                  onClick={() => switchTab('admins')}
                  className="flex-[1_1_140px] sm:flex-[1_1_180px] bg-white p-3.5 sm:p-4 px-4 sm:px-5 flex items-center justify-between border-0 cursor-pointer hover:bg-[#f5f0e6]/40 transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#26261f]">المشرفون</span>
                  <span className="text-xs sm:text-[13px] text-[#7a7767]">{adminUsers.length}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => switchTab('settings')}
                className="flex-[1_1_140px] sm:flex-[1_1_180px] bg-white p-3.5 sm:p-4 px-4 sm:px-5 flex items-center justify-between border-0 cursor-pointer hover:bg-[#f5f0e6]/40 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-[#26261f]">إعدادات المدرسة</span>
                <span className="text-xs sm:text-[13px] text-[#7a7767]"></span>
              </button>
            </section>
          </div>
        )}

        {/* =================================================================== */}
        {/* SUBMISSIONS LOG & REVIEW QUEUE (LIST + DETAIL PATTERN)              */}
        {/* =================================================================== */}
        {(activeTab === 'posts' || activeTab === 'queue') && (
          <div className="flex flex-col gap-4">
            {/* Filter Chips Row */}
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
              {/* Category Chips */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-[#7a7767] me-1">الفئة:</span>
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'lost', label: 'مفقودات' },
                  { id: 'complaint', label: 'شكاوى' },
                  { id: 'suggestion', label: 'مقترحات' },
                ].map((chip) => {
                  const isActive = postCategoryFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setPostCategoryFilter(chip.id)}
                      className={`h-8 px-3.5 rounded-full text-[13px] transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[#26261f] border-[#26261f] text-white font-semibold'
                          : 'bg-white border-[#e7e0d0] text-[#4a4a3e] hover:bg-[#f5f0e6]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {/* Status Chips (Shown on posts tab) */}
              {activeTab === 'posts' && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-[#7a7767] me-1">الحالة:</span>
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'pending_review', label: 'قيد المراجعة' },
                    { id: 'published', label: 'منشور' },
                    { id: 'rejected', label: 'مرفوض' },
                  ].map((chip) => {
                    const isActive = postStatusFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setPostStatusFilter(chip.id)}
                        className={`h-8 px-3.5 rounded-full text-[13px] transition-colors cursor-pointer border ${
                          isActive
                            ? 'bg-[#26261f] border-[#26261f] text-white font-semibold'
                            : 'bg-white border-[#e7e0d0] text-[#4a4a3e] hover:bg-[#f5f0e6]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* List + Detail Container */}
            <div className="flex flex-wrap gap-[18px] items-start">
              {/* LIST CARD */}
              <div
                className={`flex-[1.3_1_380px] w-full bg-white border border-[#e7e0d0] rounded-2xl overflow-hidden shadow-xs ${
                  mobileDetailView ? 'hidden md:block' : 'block'
                }`}
              >
                {filteredPosts.length === 0 ? (
                  <div className="p-12 text-center text-sm text-[#7a7767]">
                    لا توجد مشاركات مطابقة للبحث أو التصفية
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-[#efe9db]">
                    {filteredPosts.map((post) => {
                      const isSelected = selectedPost?.id === post.id;
                      return (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => {
                            setSelectedPostId(post.id);
                            setMobileDetailView(true);
                          }}
                          className={`w-full text-start p-3.5 px-4.5 flex flex-col gap-1 transition-colors cursor-pointer border-0 outline-none border-inline-end-[3px] ${
                            isSelected
                              ? 'bg-[#f1f4e6] border-inline-end-[#56672f]'
                              : 'bg-transparent border-inline-end-transparent hover:bg-[#f5f0e6]/50'
                          }`}
                        >
                          {/* Line 1: Category pill, author, class, status dot + label */}
                          <div className="flex items-center gap-2">
                            <CategoryPill category={post.category} />
                            <span className="text-sm font-bold text-[#26261f]">
                              {post.author_name}
                            </span>
                            <span className="text-xs text-[#7a7767]">
                              فصل {post.class_name || post.class_code || 'عام'}
                            </span>
                            <div className="ms-auto flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  post.status === 'published'
                                    ? 'bg-[#56672f]'
                                    : post.status === 'pending_review'
                                    ? 'bg-[#d9a21b]'
                                    : 'bg-[#c0392b]'
                                }`}
                              />
                              <span className="text-xs text-[#7a7767]">
                                {post.status === 'published' && 'منشور'}
                                {post.status === 'pending_review' && 'قيد المراجعة'}
                                {post.status === 'rejected' && 'مرفوض'}
                              </span>
                            </div>
                          </div>

                          {/* Line 2: post text single line with ellipsis */}
                          <div className="text-sm text-[#26261f] truncate w-full">
                            {post.body}
                          </div>

                          {/* Line 3: date · device */}
                          <div className="text-xs text-[#9a9684]">
                            {format24hDateTime(post.created_at)} · {post.phone_model || 'جهاز مدرسي'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* DETAIL CARD */}
              <div
                className={`flex-[1_1_320px] w-full bg-white border border-[#e7e0d0] rounded-2xl p-4 sm:p-[22px] flex-col gap-[18px] md:sticky md:top-5 shadow-xs ${
                  mobileDetailView ? 'flex' : 'hidden md:flex'
                }`}
              >
                {selectedPost ? (
                  <>
                    {/* On mobile: Return to list button */}
                    <button
                      type="button"
                      onClick={() => setMobileDetailView(false)}
                      className="md:hidden flex items-center gap-2 text-xs font-bold text-[#56672f] hover:text-[#44521f] pb-3 border-b border-[#efe9db] w-full text-start cursor-pointer border-0 bg-transparent"
                    >
                      <ArrowRight className="w-4 h-4" strokeWidth={2} />
                      <span>العودة إلى قائمة المشاركات ({filteredPosts.length})</span>
                    </button>

                    {/* Top: Category + Status + Resolved pill + Date */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <CategoryPill category={selectedPost.category} />
                      <StatusPill status={selectedPost.status} />
                      {selectedPost.resolved_at && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e5ecd3] text-[#44521f]">
                          تم الحل
                        </span>
                      )}
                      <span className="ms-auto text-xs text-[#7a7767]">
                        {format24hDateTime(selectedPost.created_at)}
                      </span>
                    </div>

                    {/* Author & Class */}
                    <div>
                      <h2 className="text-xl font-bold text-[#26261f]">
                        {selectedPost.author_name}
                      </h2>
                      <p className="text-[13px] text-[#7a7767] mt-0.5">
                        فصل {selectedPost.class_name || selectedPost.class_code || 'عام'}
                      </p>
                    </div>

                    {/* Post Text Block */}
                    <div className="bg-[#f5f0e6] rounded-xl p-4 text-base leading-[1.8] text-[#26261f]">
                      {selectedPost.body}
                    </div>

                    {/* 2-column Metadata Grid */}
                    <div className="grid grid-cols-2 gap-x-4.5 gap-y-3.5">
                      <div>
                        <span className="block text-xs text-[#7a7767]">الجهاز</span>
                        <span className="text-[13px] font-semibold text-[#26261f]">
                          {selectedPost.phone_model || 'غير محدد'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-[#7a7767]">المعرّف</span>
                        <span className="text-[13px] font-semibold font-mono text-[#26261f]" dir="ltr">
                          {selectedPost.short_device_id || selectedPost.device_id?.substring(0, 10) || 'غير محدد'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-[#7a7767]">الإعجابات</span>
                        <span className="text-[13px] font-semibold text-[#26261f]">
                          {selectedPost.likes_count || 0}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-[#7a7767]">حالة الجهاز</span>
                        <span
                          className={`text-[13px] font-semibold ${
                            selectedPost.device_can_post === false
                              ? 'text-[#c0392b]'
                              : 'text-[#44521f]'
                          }`}
                        >
                          {selectedPost.device_can_post === false ? 'محظور من النشر' : 'مسموح له بالنشر'}
                        </span>
                      </div>
                    </div>

                    {/* Action Row */}
                    <div className="border-t border-[#efe9db] pt-4 flex items-center gap-2 flex-wrap">
                      {/* Approval buttons if pending */}
                      {selectedPost.status === 'pending_review' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(selectedPost.id, 'published')}
                            className="h-10 px-4 bg-[#56672f] hover:bg-[#44521f] text-white text-sm font-semibold rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                          >
                            <Check className="w-4 h-4" strokeWidth={2} />
                            <span>اعتماد ونشر</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(selectedPost.id, 'rejected')}
                            className="h-10 px-4 bg-[#f0e6e4] hover:bg-[#e7d5d2] text-[#8a3a30] text-sm font-semibold rounded-[10px] flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                          >
                            <XCircle className="w-4 h-4" strokeWidth={1.8} />
                            <span>رفض</span>
                          </button>
                        </>
                      )}

                      {/* تم الحل / إلغاء الحل */}
                      <button
                        type="button"
                        onClick={() => handleTogglePostResolved(selectedPost.id, !Boolean(selectedPost.resolved_at))}
                        className={`h-10 px-4 text-sm font-semibold rounded-[10px] transition-colors cursor-pointer ${
                          selectedPost.resolved_at
                            ? 'bg-white border border-[#e7e0d0] text-[#4a4a3e] hover:bg-[#f5f0e6]'
                            : 'bg-[#56672f] hover:bg-[#44521f] text-white border-0'
                        }`}
                      >
                        {selectedPost.resolved_at ? 'إلغاء الحل' : 'تم الحل'}
                      </button>

                      {/* حظر الجهاز / فك الحظر */}
                      {selectedPost.device_can_post === false ? (
                        <button
                          type="button"
                          onClick={() => selectedPost.device_id && handleUnblockDevice(selectedPost.device_id)}
                          className="h-10 px-3.5 bg-white border border-[#e7e0d0] text-[#26261f] text-[13px] font-semibold rounded-[10px] hover:bg-[#f5f0e6] transition-colors cursor-pointer"
                        >
                          فك الحظر
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            selectedPost.device_id &&
                            openBlockModal({
                              id: selectedPost.device_id,
                              studentName: selectedPost.author_name,
                              className: selectedPost.class_name || selectedPost.class_code,
                              userAgent: selectedPost.phone_model,
                            })
                          }
                          className="h-10 px-3.5 bg-[#fbe9e6] border border-[#f0c4be] text-[#a8332a] text-[13px] font-semibold rounded-[10px] hover:bg-[#f8d7d2] transition-colors cursor-pointer"
                        >
                          حظر الجهاز
                        </button>
                      )}

                      {/* حذف */}
                      <button
                        type="button"
                        onClick={() => handleDeletePost(selectedPost.id)}
                        className="ms-auto flex items-center gap-1.5 text-[13px] font-semibold text-[#c0392b] hover:text-[#962d22] bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                        <span>حذف</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-12 text-center text-sm text-[#7a7767]">
                    اختر مشاركة من القائمة لعرض تفاصيلها
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* UNTOUCHED INNER PAGES (Placed directly inside the new shell)       */}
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
              <>
                {/* Mobile Cards (< md) */}
                <div className="md:hidden flex flex-col gap-3">
                  {filteredBlockedDevices.map((device) => (
                    <div
                      key={device.id}
                      className="rounded-2xl border border-[#2B2A26]/10 bg-white p-4 paper-shadow flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-base text-[#2B2A26]">
                            {device.display_name || 'طالب غير محدد'}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            {device.class_code ? (
                              <span className="rounded-md bg-[#5B6B3A]/10 px-2 py-0.5 text-xs font-bold text-[#5B6B3A]">
                                فصل {device.class_code}
                              </span>
                            ) : (
                              <span className="text-xs text-[#6E6B63]">غير مربوط بفصل</span>
                            )}
                            {device.class_name && (
                              <span className="text-xs text-[#6E6B63]">({device.class_name})</span>
                            )}
                          </div>
                        </div>
                        <span className="rounded-full bg-[#2B2A26]/5 px-2.5 py-1 text-xs font-bold text-[#2B2A26] shrink-0">
                          {device.post_count || 0} مشاركات
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E6B63] bg-[#f5f0e6]/50 p-2.5 rounded-xl">
                        <div className="flex items-center gap-1.5 font-medium text-[#2B2A26]">
                          <Smartphone className="h-3.5 w-3.5 text-[#6E6B63]" />
                          <span>{device.user_agent}</span>
                        </div>
                        <span className="font-mono text-[11px]">ID: {device.short_id}</span>
                        <div className="flex items-center gap-1 ms-auto">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            {device.blocked_at
                              ? new Date(device.blocked_at).toLocaleDateString('ar-EG', {
                                  day: 'numeric',
                                  month: 'short',
                                })
                              : 'غير محدد'}
                          </span>
                        </div>
                      </div>

                      {device.block_reason ? (
                        <div className="rounded-xl border border-[#E0654B]/20 bg-[#FCECE6]/60 p-2.5 text-xs font-medium text-[#964028] leading-relaxed break-words">
                          <span className="font-bold block mb-0.5">سبب الحظر:</span>
                          {device.block_reason}
                        </div>
                      ) : (
                        <div className="text-xs text-[#6E6B63] italic">بدون سبب محدد (مخالفة عامة)</div>
                      )}

                      <div className="flex items-center gap-2 pt-2 border-t border-[#2B2A26]/8">
                        <button
                          type="button"
                          onClick={() =>
                            openBlockModal({
                              id: device.id,
                              studentName: device.display_name,
                              className: device.class_code || device.class_name,
                              userAgent: device.user_agent,
                              existingReason: device.block_reason,
                            })
                          }
                          className="flex-1 h-9 flex items-center justify-center gap-1.5 rounded-xl border border-[#2B2A26]/10 bg-white text-xs font-bold text-[#6E6B63] hover:text-[#2B2A26] hover:bg-[#F6F1E7] transition cursor-pointer"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          <span>تعديل السبب</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUnblockDevice(device.id)}
                          className="flex-1 h-9 flex items-center justify-center gap-1.5 rounded-xl bg-[#5B6B3A] text-xs font-bold text-white hover:bg-[#4A582E] transition active:scale-95 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>إلغاء الحظر</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (>= md) */}
                <div className="hidden md:block overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white paper-shadow">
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
              </>
            )}
          </div>
        )}

{activeTab === 'events' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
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

{activeTab === 'news' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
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

{activeTab === 'classes' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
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

{activeTab === 'admins' && adminUser.role === 'owner' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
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

            {/* Mobile Admin Cards (< md) */}
            <div className="md:hidden flex flex-col gap-3">
              {adminUsers.map((a) => (
                <div key={a.id} className="rounded-2xl border border-[#2B2A26]/10 bg-white p-4 paper-shadow flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B6B3A]/10 text-[#5B6B3A]">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-bold text-sm text-[#2B2A26] font-mono block">
                          {a.username}
                        </span>
                        <span className="text-[11px] text-[#6E6B63]">
                          {new Date(a.created_at).toLocaleDateString('ar-SA')}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        a.role === 'owner'
                          ? 'bg-[#5B6B3A]/15 text-[#5B6B3A]'
                          : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {a.role === 'owner' ? 'مالك النظام' : 'مشرف'}
                    </span>
                  </div>
                  {!a.isProtected && a.role !== 'owner' && (
                    <button
                      onClick={async () => {
                        if (!confirm(`هل أنت متأكد من حذف حساب المشرف ${a.username}؟`)) return;
                        const res = await fetch(`/api/admin/admins/${a.id}`, { method: 'DELETE' });
                        if (res.ok) {
                          setAdminUsers((prev) => prev.filter((adm) => adm.id !== a.id));
                          showFeedback('تم حذف حساب المشرف بنجاح');
                        }
                      }}
                      className="mt-1 h-8 rounded-xl px-3 text-xs font-bold text-[#E0654B] bg-[#E0654B]/10 hover:bg-[#E0654B]/20 transition flex items-center justify-center gap-1.5 cursor-pointer border-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف المشرف</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Admin Table (>= md) */}
            <div className="hidden md:block overflow-hidden rounded-3xl border border-[#2B2A26]/10 bg-white paper-shadow">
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

                <div className="pt-4 border-t border-[#2B2A26]/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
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
                    className="w-full sm:w-auto rounded-2xl bg-[#5B6B3A] px-8 py-3 font-display text-sm text-white shadow-md hover:bg-[#47542C] transition active:scale-95 cursor-pointer text-center"
                  >
                    حفظ وتطبيق الإعدادات
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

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