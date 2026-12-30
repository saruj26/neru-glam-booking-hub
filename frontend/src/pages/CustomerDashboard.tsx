import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/use-toast";
import {
  LayoutDashboard,
  Calendar,
  Tag,
  Award,
  Sparkles,
  Leaf,
  Bell,
  User,
  LogOut,
  Clock,
  CheckCircle,
  ArrowRight,
  Search,
  Star,
  Gift,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  Edit,
  Key,
  Check,
  Crown,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  CalendarCheck,
  Home,
  Settings,
  Sun,
  Moon,
  Package,
  Image,
  Lightbulb,
  Flower2,
  Armchair,
  ListOrdered,
} from "lucide-react";
import neruLogo from '@/assets/neru-logo-rose.png';
import neruIcon from '@/assets/neru-icon-rose.png';
import { SpaIllustration, LeafSprig, CalendarIllustration } from '@/components/customer/PortalArt';
import type { ServiceData } from "@/components/admin/ServiceForm";
import {
  getActiveTipsAsync,
  formatDate,
  type BeautyTip,
} from "@/lib/tipsUtils";
import { bookingsApi, offersApi, authApi } from "@/lib/apiService";
import type { StoredBooking, Offer } from "@/lib/paymentUtils";

/* ─── Service seed (fallback when admin page not yet visited) ────── */
const SVC_SEED: ServiceData[] = [
  {
    id: "birthday-basic",
    title: "Basic Birthday Glam",
    description:
      "A fresh, youthful look perfect for daytime birthday celebrations.",
    category: "birthday",
    price: "₹2,500",
    image:
      "https://images.unsplash.com/photo-1596704017254-9b80443994d7?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1596704017254-9b80443994d7?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "birthday-premium",
    title: "Premium Birthday Glam",
    description:
      "Elevated makeup with shimmer and glow, perfect for evening parties.",
    category: "birthday",
    price: "₹3,500",
    image:
      "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "birthday-themed",
    title: "Themed Birthday Makeup",
    description: "Customized makeup to match your birthday theme or costume.",
    category: "birthday",
    price: "₹4,500",
    image:
      "https://images.unsplash.com/photo-1617220275046-90170ad2815f?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1617220275046-90170ad2815f?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "puberty-traditional",
    title: "Traditional Ceremony Look",
    description:
      "Classic makeup style perfect for traditional puberty ceremonies.",
    category: "puberty",
    price: "₹4,000",
    image:
      "https://images.unsplash.com/photo-1487412947147-5cdc1cdc5564?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1487412947147-5cdc1cdc5564?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "puberty-modern",
    title: "Modern Ceremony Look",
    description:
      "Contemporary makeup with traditional elements for a fresh take.",
    category: "puberty",
    price: "₹5,000",
    image:
      "https://images.unsplash.com/photo-1613324446652-383d8b677c7c?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1613324446652-383d8b677c7c?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "reception-minimal",
    title: "Minimal Reception Glam",
    description: "Subtle, elegant makeup perfect for daytime receptions.",
    category: "reception",
    price: "₹5,500",
    image:
      "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "reception-glamour",
    title: "Full Glamour Reception",
    description:
      "Show-stopping makeup with dramatic eyes and perfect contouring.",
    category: "reception",
    price: "₹9,000",
    image:
      "https://images.unsplash.com/photo-1602910344008-22f323cc1817?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1602910344008-22f323cc1817?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "wedding-traditional",
    title: "Traditional Bridal Makeup",
    description:
      "Classic bridal look with traditional elements and rich colors.",
    category: "wedding",
    price: "₹12,000",
    image:
      "https://images.unsplash.com/photo-1595159901089-7d0b3608515e?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1595159901089-7d0b3608515e?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "wedding-luxury",
    title: "Luxury Bridal Package",
    description:
      "Premium bridal makeup with hair styling, draping assistance, and touch-ups.",
    category: "wedding",
    price: "₹18,000",
    image:
      "https://images.unsplash.com/photo-1607779097040-17baf87ddab0?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1607779097040-17baf87ddab0?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
  {
    id: "festive-makeup",
    title: "Festive Makeup",
    description:
      "Special makeup for celebrations like Diwali, Eid, Christmas, etc.",
    category: "other",
    price: "₹2,000",
    image:
      "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=800&q=80",
    ],
    active: true,
  },
];

/* ─── Types ──────────────────────────────────────────────────────── */
interface AuthUser {
  name: string;
  email: string;
  phone: string;
  address: string;
  memberSince: string;
  level: string;
  points: number;
  pointsForNext: number;
  nextLevel: string;
}

/* ─── Helpers ────────────────────────────────────────────────────── */
function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const NOTIFS = [
  {
    id: 1,
    type: "confirmation",
    title: "Booking Confirmed!",
    body: "Your Bridal Makeup on 25 Jun at 9:00 AM is confirmed with Neru Priya.",
    time: "2 hours ago",
  },
  {
    id: 2,
    type: "reminder",
    title: "Upcoming Appointment",
    body: "Reminder: Reception Makeup on 10 Jul. Please arrive 15 min early.",
    time: "1 day ago",
  },
  {
    id: 3,
    type: "offer",
    title: "Festival Sale is Live!",
    body: "Save 25% on all services this festival season. Valid till 15 Aug.",
    time: "3 days ago",
  },
  {
    id: 4,
    type: "announcement",
    title: "New Artist Joined",
    body: "Celebrity makeup artist Meena Sharma has joined the Neru Beauty team!",
    time: "5 days ago",
  },
  {
    id: 5,
    type: "points",
    title: "Points Earned!",
    body: "You earned 350 loyalty points for Birthday Makeup. Total: 1,250 pts.",
    time: "1 week ago",
  },
];


const RECOMMENDED = [
  {
    id: "wedding",
    title: "Wedding Makeup",
    desc: "Full bridal look with HD foundation & airbrush finish",
    price: "₹8,500",
    badge: "Popular",
  },
  {
    id: "reception",
    title: "Reception Makeup",
    desc: "Glamorous evening look with expert contouring & glow",
    price: "₹6,500",
    badge: "New",
  },
  {
    id: "birthday",
    title: "Birthday Party Look",
    desc: "Fresh & vibrant party-ready look in under 2 hours",
    price: "₹3,500",
    badge: "",
  },
  {
    id: "puberty",
    title: "Puberty Ceremony Makeup",
    desc: "Traditional cultural ceremony look with accessory styling",
    price: "₹4,000",
    badge: "Trending",
  },
];

/* ─── Badge helpers ──────────────────────────────────────────────── */
const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  pending_payment: "Pending Payment",
  partially_paid: "Partially Paid",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};
const BADGE_CLS: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  pending_payment: "bg-orange-50 text-orange-700",
  partially_paid: "bg-sky-50 text-sky-700",
  confirmed: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};
const DOT_CLS: Record<string, string> = {
  pending: "bg-amber-400",
  pending_payment: "bg-orange-400",
  partially_paid: "bg-sky-400",
  confirmed: "bg-blue-400",
  completed: "bg-emerald-500",
  cancelled: "bg-red-400",
};
const StatusBadge = ({ status }: { status: string }) => {
  const key = status.toLowerCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${BADGE_CLS[key] ?? BADGE_CLS.pending}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${DOT_CLS[key] ?? DOT_CLS.pending}`}
      />
      {STATUS_LABEL[key] ?? status}
    </span>
  );
};

const NOTIF_ICON: Record<string, { icon: typeof CheckCircle; cls: string }> = {
  confirmation: { icon: CheckCircle, cls: "bg-emerald-100 text-emerald-600" },
  reminder: { icon: Clock, cls: "bg-amber-100 text-amber-600" },
  offer: { icon: Tag, cls: "bg-rose-100 text-rose-600" },
  announcement: { icon: MessageSquare, cls: "bg-blue-100 text-blue-600" },
  points: { icon: Star, cls: "bg-pink-100 text-pink-600" },
};

/* ─── Navigation config ──────────────────────────────────────────── */
const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "bookings", label: "My Bookings", icon: Calendar },
  { id: "services", label: "Our Services", icon: Flower2 },
  { id: "offers", label: "Offers & Deals", icon: Tag },
  { id: "loyalty", label: "Loyalty Rewards", icon: Award },
  { id: "recommended", label: "Recommended", icon: Sparkles },
  { id: "tips", label: "Beauty Tips", icon: Leaf },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "profile", label: "My Profile", icon: User },
];

/* ─── Service tab config ─────────────────────────────────────────── */
const SVC_TABS = [
  { key: "birthday", label: "Birthday" },
  { key: "puberty", label: "Puberty Ceremony" },
  { key: "reception", label: "Reception" },
  { key: "wedding", label: "Wedding" },
  { key: "other", label: "Other" },
] as const;

/* ─── Shared section header (calendar icon + title + action link) ─── */
function SectionHeader({
  icon: Icon,
  title,
  action,
  onAction,
}: {
  icon: typeof Calendar;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h3 className="np-heading text-lg font-bold flex items-center gap-2">
        <Icon size={18} strokeWidth={1.8} style={{ color: "var(--np-pink)" }} />
        {title}
      </h3>
      {action && onAction && (
        <button
          onClick={onAction}
          className="np-link text-[13px] inline-flex items-center gap-1 rounded-lg px-1 hover:gap-1.5 transition-all"
        >
          {action} <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

/* ─── Sidebar Nav (full on desktop & drawer, icon rail on tablet) ─── */
function SidebarNav({
  active,
  onNav,
  user,
  onSignOut,
  unread,
  compact = false,
}: {
  active: string;
  onNav: (id: string) => void;
  user: { name: string; initials: string; level: string };
  onSignOut: () => void;
  unread: number;
  compact?: boolean;
}) {
  return (
    <div className="np-sidebar relative flex flex-col h-full py-5 overflow-hidden">
      {/* subtle floral decoration */}
      <LeafSprig className="pointer-events-none absolute -bottom-4 -left-6 w-44 h-44 text-white/10" />

      {/* Logo */}
      <div className={compact ? "px-3 mb-6" : "px-5 mb-6"}>
        <div
          className="rounded-2xl shadow-lg flex items-center justify-center"
          style={{ background: "#fff", padding: compact ? "6px" : "10px 14px" }}
        >
          <img
            src={compact ? neruIcon : neruLogo}
            alt="Neru Beauty – Premium Salon"
            className={compact ? "w-10 h-10 object-contain" : "w-full h-auto max-h-[78px] object-contain"}
          />
        </div>
        {!compact && (
          <p className="text-white/85 text-[10px] font-semibold tracking-[0.32em] uppercase mt-3.5 text-center">
            Customer Portal
          </p>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Customer portal" className="relative flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              title={compact ? label : undefined}
              aria-label={compact ? label : undefined}
              aria-current={isActive ? "page" : undefined}
              className={`relative w-full flex items-center ${compact ? "justify-center h-11" : "gap-3 px-4 py-2.5"} rounded-xl text-[14px] font-medium transition-all duration-200 ${
                isActive
                  ? "text-white bg-white/20 ring-1 ring-white/30 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.25)]"
                  : "text-white/85 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon size={18} strokeWidth={1.8} className="text-white flex-shrink-0" />
              {!compact && <span className="truncate">{label}</span>}
              {id === "notifications" &&
                unread > 0 &&
                (compact ? (
                  <span className="absolute top-2 right-3 w-2 h-2 rounded-full" style={{ background: "#fff" }} />
                ) : (
                  <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center" style={{ background: "#fff", color: "#E91E63" }}>
                    {unread}
                  </span>
                ))}
            </button>
          );
        })}
      </nav>

      {/* Profile + sign out */}
      <div className={`relative mt-4 space-y-2 ${compact ? "px-3" : "px-4"}`}>
        {compact ? (
          <div
            className="mx-auto w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white ring-2 ring-white/40"
            style={{ background: "var(--np-avatar)" }}
            title={user.name}
          >
            {user.initials}
          </div>
        ) : (
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/10 ring-1 ring-white/15">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ring-2 ring-white/40"
              style={{ background: "var(--np-avatar)" }}
            >
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-white text-[13px] font-semibold truncate">{user.name}</p>
              <p className="text-white/70 text-[11px] truncate">{user.level} Member</p>
            </div>
          </div>
        )}
        <button
          onClick={onSignOut}
          title={compact ? "Sign Out" : undefined}
          aria-label={compact ? "Sign Out" : undefined}
          className={`flex items-center ${compact ? "justify-center h-10" : "gap-3 px-4 py-2.5"} w-full rounded-xl text-white/85 hover:text-white hover:bg-white/10 transition-all text-[14px] font-medium`}
        >
          <LogOut size={18} strokeWidth={1.8} /> {!compact && "Sign Out"}
        </button>
      </div>
    </div>
  );
}

/* ─── Main Dashboard ─────────────────────────────────────────────── */
const CustomerDashboard = () => {
  const navigate = useNavigate();

  /* ── Auth guard ── */
  useEffect(() => {
    if (!localStorage.getItem("neru-customer-auth")) navigate("/login");
  }, [navigate]);

  /* ── Current user from localStorage ── */
  const [currentUser, setCurrentUser] = useState<AuthUser>(() => {
    try {
      const raw = localStorage.getItem("neru-customer-auth");
      if (raw) return JSON.parse(raw) as AuthUser;
    } catch {}
    return {
      name: "Guest",
      email: "",
      phone: "",
      address: "",
      memberSince: "Recently",
      level: "Silver",
      points: 0,
      pointsForNext: 500,
      nextLevel: "Gold",
    };
  });
  const userInitials = getInitials(currentUser.name);
  const firstName = currentUser.name.split(" ")[0];

  const handleSignOut = () => {
    localStorage.removeItem("neru-customer-auth");
    navigate("/login");
  };

  /* ── UI state ── */
  const [section, setSection] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("neru-theme") === "dark",
  );

  /* ── Bookings state ── */
  const [bSearch, setBSearch] = useState("");
  const [bTab, setBTab] = useState<
    "all" | "active" | "completed" | "cancelled"
  >("all");

  /* ── Services state ── */
  const [allServices, setAllServices] = useState<ServiceData[]>([]);
  const [svcTab, setSvcTab] = useState<
    "birthday" | "puberty" | "reception" | "wedding" | "other"
  >("birthday");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("neru-services");
      if (raw) {
        const parsed = JSON.parse(raw) as ServiceData[];
        setAllServices(parsed.length ? parsed : SVC_SEED);
        if (!parsed.length)
          localStorage.setItem("neru-services", JSON.stringify(SVC_SEED));
      } else {
        localStorage.setItem("neru-services", JSON.stringify(SVC_SEED));
        setAllServices(SVC_SEED);
      }
    } catch {
      setAllServices(SVC_SEED);
    }
  }, []);

  /* ── Tips state ── */
  const [tipsList, setTipsList] = useState<BeautyTip[]>([]);
  const [featTips, setFeatTips] = useState<BeautyTip[]>([]);

  useEffect(() => {
    getActiveTipsAsync()
      .then((tips) => {
        setTipsList(tips);
        setFeatTips(tips.filter((t) => t.featured).slice(0, 3));
      })
      .catch(() => {});
  }, []);

  /* ── Real bookings from backend ── */
  const [realBookings, setRealBookings] = useState<StoredBooking[]>([]);
  useEffect(() => {
    if (currentUser.email) {
      bookingsApi
        .getByCustomer(currentUser.email)
        .then(setRealBookings)
        .catch(() => {});
    }
  }, [currentUser.email]);

  /* ── Offers from backend ── */
  const [activeOffers, setActiveOffers] = useState<Offer[]>([]);
  useEffect(() => {
    offersApi
      .getActive()
      .then(setActiveOffers)
      .catch(() => {});
  }, []);

  /* ── Notifications ── */
  const [readIds, setReadIds] = useState<number[]>([3, 4, 5]);

  /* ── Profile edit ── */
  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: currentUser.name,
    email: currentUser.email,
    phone: currentUser.phone,
    address: currentUser.address,
  });

  /* ── Refs ── */
  const mainRef = useRef<HTMLElement>(null);
  const desktopNotifRef = useRef<HTMLDivElement>(null);
  const desktopProfileRef = useRef<HTMLDivElement>(null);
  const mobileNotifRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  /* ── Scroll effect ── */
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 20);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  /* ── Dark mode persistence ── */
  useEffect(() => {
    localStorage.setItem("neru-theme", isDark ? "dark" : "light");
  }, [isDark]);

  /* ── Desktop click-outside ── */
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target    = e.target as Node;
      const inNotif =
        (desktopNotifRef.current?.contains(target) ?? false) ||
        (mobileNotifRef.current?.contains(target) ?? false);
      const inProfile =
        (desktopProfileRef.current?.contains(target) ?? false) ||
        (mobileProfileRef.current?.contains(target) ?? false);
      if (!inNotif)                setShowNotifPanel(false);
      if (!inProfile && !inNotif) setShowProfileMenu(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  /* ── Computed ── */
  const unread = NOTIFS.filter((n) => !readIds.includes(n.id)).length;

  const filteredBookings = useMemo(() => {
    let b = realBookings;
    if (bTab === "active")
      b = b.filter((x) =>
        ["confirmed", "pending_payment", "partially_paid"].includes(x.status),
      );
    if (bTab === "completed") b = b.filter((x) => x.status === "completed");
    if (bTab === "cancelled") b = b.filter((x) => x.status === "cancelled");
    if (bSearch)
      b = b.filter(
        (x) =>
          x.service.name.toLowerCase().includes(bSearch.toLowerCase()) ||
          (x.id ?? "").toLowerCase().includes(bSearch.toLowerCase()),
      );
    return b;
  }, [bSearch, bTab, realBookings]);

  const activeBookings = realBookings.filter((b) =>
    ["confirmed", "pending_payment", "partially_paid"].includes(b.status),
  );
  const completedCount = realBookings.filter(
    (b) => b.status === "completed",
  ).length;

  const nav = (id: string) => {
    setSection(id);
    setMenuOpen(false);
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ── Shared notification panel content ─────────────────────────── */
  const renderNotifPanelContent = () => (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3 pt-1">
        <p className="font-bold text-neru-darkGray text-sm">Notifications</p>
        <div className="flex items-center gap-3">
          {unread > 0 && (
            <button
              onClick={() => setReadIds(NOTIFS.map((n) => n.id))}
              className="text-[11px] font-semibold text-neru-rose hover:underline"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={() => setShowNotifPanel(false)}
            className="lg:hidden text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {NOTIFS.map((n) => {
          const isRead = readIds.includes(n.id);
          const cfg = NOTIF_ICON[n.type] ?? NOTIF_ICON.announcement;
          const Icon = cfg.icon;
          return (
            <div
              key={n.id}
              onClick={() => {
                setReadIds((p) => (p.includes(n.id) ? p : [...p, n.id]));
                setShowNotifPanel(false);
                nav("notifications");
              }}
              className={`flex gap-3 p-3 rounded-xl cursor-pointer transition-all ${isRead ? "bg-gray-50 hover:bg-gray-100" : "bg-rose-50/60 border border-neru-rose/10 hover:bg-rose-50"}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${cfg.cls}`}
              >
                <Icon size={13} />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-xs font-bold ${isRead ? "text-gray-600" : "text-neru-darkGray"}`}
                >
                  {n.title}
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed line-clamp-2">
                  {n.body}
                </p>
                <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                  <Clock size={9} />
                  {n.time}
                </p>
              </div>
              {!isRead && (
                <span className="w-2 h-2 rounded-full bg-neru-rose flex-shrink-0 mt-1" />
              )}
            </div>
          );
        })}
      </div>
      <button
        onClick={() => {
          setShowNotifPanel(false);
          nav("notifications");
        }}
        className="w-full mt-3 py-2.5 rounded-xl text-xs font-semibold text-neru-rose bg-neru-rose/8 hover:bg-neru-rose/15 transition-colors flex items-center justify-center gap-1.5"
      >
        View All Notifications <ChevronRight size={12} />
      </button>
    </div>
  );

  /* ── Shared profile dropdown content ───────────────────────────── */
  const renderProfileDropdownContent = () => (
    <div className="py-2">
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
            style={{ background: "var(--np-avatar)" }}
          >
            {userInitials}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-neru-darkGray truncate">
              {currentUser.name}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {currentUser.email}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5 mt-2.5">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-amber-700 bg-amber-50 flex items-center gap-1">
            <Crown size={9} />
            {currentUser.level}
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-rose-700 bg-rose-50">
            {currentUser.points.toLocaleString()} pts
          </span>
        </div>
      </div>
      {(
        [
          {
            icon: User,
            label: "My Profile",
            action: () => {
              nav("profile");
              setShowProfileMenu(false);
            },
          },
          {
            icon: Calendar,
            label: "My Bookings",
            action: () => {
              nav("bookings");
              setShowProfileMenu(false);
            },
          },
          {
            icon: Award,
            label: "Loyalty Rewards",
            action: () => {
              nav("loyalty");
              setShowProfileMenu(false);
            },
          },
          {
            icon: Bell,
            label: "Notifications",
            action: () => {
              nav("notifications");
              setShowProfileMenu(false);
            },
          },
          {
            icon: Settings,
            label: "Settings",
            action: () => {
              toast({ title: "Settings", description: "Coming soon!" });
              setShowProfileMenu(false);
            },
          },
        ] as const
      ).map(({ icon: Icon, label, action }) => (
        <button
          key={label}
          onClick={action}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
        >
          <Icon size={14} className="text-neru-rose" />
          {label}
        </button>
      ))}
      <div className="border-t border-gray-100 mt-1">
        <button
          onClick={() => {
            handleSignOut();
            setShowProfileMenu(false);
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </div>
  );

  /* ══════════════════════════════════════════════════════════════════
     SECTION RENDERERS
  ══════════════════════════════════════════════════════════════════ */

  /* Service image lookup — bookings only store the service name, so we
     match it against the service catalogue to show a thumbnail. */
  const serviceImage = (name: string) =>
    allServices.find((s) => s.title.toLowerCase() === name.toLowerCase())?.image;

  const STAT_CARDS = [
    {
      label: "Total Bookings",
      value: realBookings.length,
      sub: "All time",
      icon: Calendar,
      color: "#E91E63",
      bg: "#FFE4EE",
      border: "#FBCFE0",
      darkBg: "rgba(233,30,99,0.14)",
    },
    {
      label: "Active Bookings",
      value: activeBookings.length,
      sub: "Pending / Upcoming",
      icon: Clock,
      color: "#F97316",
      bg: "#FFEDDC",
      border: "#FED7B5",
      darkBg: "rgba(249,115,22,0.14)",
    },
    {
      label: "Completed Services",
      value: completedCount,
      sub: "Successfully done",
      icon: CheckCircle,
      color: "#10B981",
      bg: "#DCF5EA",
      border: "#BBEBD5",
      darkBg: "rgba(16,185,129,0.14)",
    },
    {
      label: "Active Offers",
      value: activeOffers.length,
      sub: "Claim before expiry",
      icon: Gift,
      color: "#F43F5E",
      bg: "#FFE4E6",
      border: "#FECDD3",
      darkBg: "rgba(244,63,94,0.14)",
    },
  ];

  const renderOverview = () => (
    <div className="space-y-6">
      {/* ── Welcome banner ─────────────────────────────────────────── */}
      <section
        aria-label="Welcome"
        className="np-on-gradient relative overflow-hidden rounded-[20px]"
        style={{ background: "var(--np-gradient)", boxShadow: "var(--np-shadow-lg)" }}
      >
        <div
          className="absolute -top-24 -left-16 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle,rgba(255,255,255,0.18),transparent 70%)" }}
        />
        <SpaIllustration className="hidden md:block absolute right-0 bottom-0 h-full w-[55%] max-w-[480px] pointer-events-none" />

        <div className="relative z-10 p-5 sm:p-6 md:max-w-[58%]">
          <div className="flex items-center gap-4">
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold text-sm sm:text-base text-white flex-shrink-0 ring-[3px] ring-white/30 shadow-lg"
              style={{ background: "var(--np-avatar)" }}
            >
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="np-heading !text-white text-base font-semibold leading-tight">
                Welcome Back,
              </p>
              <h2 className="np-heading !text-white text-lg sm:text-2xl font-bold leading-tight break-words">
                {currentUser.name}
              </h2>
            </div>
          </div>
          <p className="text-white/95 text-[13px] sm:text-sm mt-3">
            Ready for your next beauty <span className="whitespace-nowrap">transformation? ✨</span>
          </p>
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-2.5 mt-4">
            <Link
              to="/booking"
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 h-14 sm:h-10 px-2 sm:px-4 rounded-xl text-[11px] sm:text-[13px] font-semibold whitespace-nowrap shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all"
              style={{ background: "#fff", color: "#E91E63" }}
            >
              <Calendar size={16} /> Book Now
            </Link>
            <button
              onClick={() => nav("services")}
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 h-14 sm:h-10 px-2 sm:px-4 rounded-xl text-[11px] sm:text-[13px] font-semibold whitespace-nowrap text-white bg-white/20 hover:bg-white/30 ring-1 ring-white/35 transition-all"
            >
              <Flower2 size={16} /> Our Services
            </button>
            <Link
              to="/contact"
              className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 h-14 sm:h-10 px-2 sm:px-4 rounded-xl text-[11px] sm:text-[13px] font-semibold whitespace-nowrap text-white bg-white/20 hover:bg-white/30 ring-1 ring-white/35 transition-all"
            >
              <Phone size={16} /> Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {STAT_CARDS.map(({ label, value, sub, icon: Icon, color, bg, border, darkBg }) => (
          <div
            key={label}
            className="relative overflow-hidden rounded-2xl p-3.5 sm:px-4 sm:py-3.5 min-h-[88px] flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3 transition-all duration-200 hover:-translate-y-0.5"
            style={{
              background: isDark ? darkBg : bg,
              border: `1px solid ${isDark ? "var(--np-border)" : border}`,
              boxShadow: "var(--np-shadow)",
            }}
          >
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.75)" }}
            >
              <Icon size={20} strokeWidth={1.8} style={{ color }} />
            </div>
            <div className="relative z-10 min-w-0">
              <p className="text-xl sm:text-[22px] font-bold leading-none" style={{ color: "var(--np-text)" }}>
                {value}
              </p>
              <p className="text-xs sm:text-[13px] font-semibold mt-1 leading-snug" style={{ color: "var(--np-text)" }}>
                {label}
              </p>
              <p className="text-[10px] sm:text-[11px] np-muted mt-0.5 leading-snug">{sub}</p>
            </div>
            <Icon
              aria-hidden="true"
              size={44}
              strokeWidth={1.4}
              className="absolute right-1 top-3 sm:top-1/2 sm:-translate-y-1/2 pointer-events-none w-9 h-9 sm:w-11 sm:h-11"
              style={{ color, opacity: 0.16 }}
            />
          </div>
        ))}
      </div>

      {/* ── Upcoming appointments ──────────────────────────────────── */}
      <section>
        <SectionHeader
          icon={Calendar}
          title="Upcoming Appointments"
          action="View all"
          onAction={() => nav("bookings")}
        />
        {activeBookings.length === 0 ? (
          <div className="np-card relative overflow-hidden px-6 py-6 text-center">
            <LeafSprig className="hidden sm:block absolute -left-3 -bottom-3 w-20 h-20 text-pink-300/40 pointer-events-none" />
            <LeafSprig className="hidden sm:block absolute -right-3 -bottom-3 w-20 h-20 text-pink-300/40 -scale-x-100 pointer-events-none" />
            <CalendarIllustration className="mx-auto w-14 h-14" />
            <p className="mt-2 text-sm font-medium" style={{ color: "var(--np-text)" }}>
              No upcoming appointments.
            </p>
            <Link
              to="/booking"
              className="np-btn-primary inline-flex items-center gap-2 h-9 px-4 mt-3 !text-[13px]"
            >
              <Calendar size={14} /> Book one now!
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {activeBookings.slice(0, 2).map((b) => {
              const img = serviceImage(b.service.name);
              return (
                <article
                  key={b.bookingId ?? b.id}
                  className="np-card p-4 flex gap-4 transition-all duration-200 hover:-translate-y-0.5"
                >
                  {img ? (
                    <img
                      src={img}
                      alt=""
                      loading="lazy"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover flex-shrink-0"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: "var(--np-soft)" }}
                    >
                      <Flower2 size={28} strokeWidth={1.6} style={{ color: "var(--np-pink)" }} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm leading-snug" style={{ color: "var(--np-text)" }}>
                        {b.service.name}
                      </p>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs np-muted mt-0.5">#{b.id}</p>
                    <div className="mt-2.5 space-y-1 text-[13px] np-muted">
                      <p className="flex items-center gap-2">
                        <Calendar size={14} style={{ color: "var(--np-pink)" }} />
                        {b.date}
                        <span aria-hidden="true">·</span>
                        <Clock size={14} style={{ color: "var(--np-orange)" }} />
                        {b.time}
                      </p>
                      <p className="flex items-center gap-2">
                        <Tag size={14} style={{ color: "var(--np-pink)" }} />₹
                        {b.pricing.finalPrice.toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => nav("bookings")}
                      className="np-link text-[13px] mt-2.5 inline-flex items-center gap-1 rounded"
                    >
                      Manage booking <ChevronRight size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Recent bookings ────────────────────────────────────────── */}
      <section>
        <SectionHeader
          icon={ListOrdered}
          title="Recent Bookings"
          action="Full history"
          onAction={() => nav("bookings")}
        />
        <div className="np-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead style={{ background: "var(--np-thead)" }}>
                <tr>
                  {[
                    { h: "Service", cls: "text-left" },
                    { h: "Date", cls: "text-left hidden sm:table-cell" },
                    { h: "Status", cls: "text-left" },
                    { h: "Amount", cls: "text-right" },
                  ].map(({ h, cls }) => (
                    <th
                      key={h}
                      scope="col"
                      className={`${cls} px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider`}
                      style={{ color: "var(--np-text)" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {realBookings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-5">
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center"
                          style={{ background: "var(--np-soft)" }}
                        >
                          <Armchair size={22} strokeWidth={1.6} style={{ color: "var(--np-pink)" }} />
                        </div>
                        <div>
                          <p style={{ color: "var(--np-text)" }}>No bookings yet.</p>
                          <Link
                            to="/booking"
                            className="np-link underline underline-offset-4 inline-flex items-center gap-1 mt-0.5 rounded"
                          >
                            Book your first appointment <ChevronRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  realBookings.slice(0, 4).map((b) => (
                    <tr
                      key={b.bookingId ?? b.id}
                      className="transition-colors hover:bg-[var(--np-soft)]"
                      style={{ borderTop: "1px solid var(--np-border)" }}
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[13px]" style={{ color: "var(--np-text)" }}>
                          {b.service.name}
                        </p>
                        <p className="np-muted text-[11px] mt-0.5">
                          #{b.id}
                          <span className="sm:hidden"> · {b.date}</span>
                        </p>
                      </td>
                      <td className="px-5 py-4 np-muted text-[13px] hidden sm:table-cell">{b.date}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4 text-right text-[13px] font-semibold whitespace-nowrap" style={{ color: "var(--np-text)" }}>
                        ₹{b.pricing.finalPrice.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── Loyalty snapshot ───────────────────────────────────────── */}
      <section className="np-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Crown size={20} strokeWidth={1.8} style={{ color: "var(--np-orange)" }} />
            <span className="np-heading font-bold text-base">{currentUser.level} Member</span>
          </div>
          <button
            onClick={() => nav("loyalty")}
            className="np-link text-sm inline-flex items-center gap-1 rounded"
          >
            Details <ChevronRight size={16} />
          </button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div>
            <p
              className="text-[22px] font-bold leading-none bg-clip-text text-transparent"
              style={{ backgroundImage: "var(--np-gradient)" }}
            >
              {currentUser.points.toLocaleString()}
            </p>
            <p className="text-xs np-muted mt-1">Loyalty Points</p>
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-xs np-muted mb-1.5">
              <span>Progress to {currentUser.nextLevel}</span>
              <span>
                {currentUser.points}/{currentUser.pointsForNext}
              </span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--np-soft)" }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min((currentUser.points / currentUser.pointsForNext) * 100, 100)}%`,
                  background: "var(--np-gradient)",
                }}
              />
            </div>
            <p className="text-[11px] np-muted mt-1.5">
              {Math.max(currentUser.pointsForNext - currentUser.points, 0)} more points to reach{" "}
              {currentUser.nextLevel}
            </p>
          </div>
        </div>
      </section>
    </div>
  );

  const renderBookings = () => (
    <div className="space-y-5">
      <div>
        <h2
          className="text-2xl font-extrabold text-neru-darkGray"
          style={{ fontFamily: "'Playfair Display',serif" }}
        >
          My Bookings
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Track, manage and review all your beauty appointments
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            value={bSearch}
            onChange={(e) => setBSearch(e.target.value)}
            placeholder="Search by service or booking ID…"
            className="w-full pl-10 pr-4 h-11 rounded-xl border border-gray-200 bg-white text-sm text-neru-darkGray placeholder-gray-400 focus:outline-none focus:border-neru-rose/40 focus:ring-2 focus:ring-neru-rose/10 transition-all"
          />
        </div>
        <div className="flex gap-1.5 bg-white border border-gray-200 rounded-xl p-1 flex-shrink-0">
          {(["all", "active", "completed", "cancelled"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setBTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${bTab === t ? "text-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
              style={
                bTab === t
                  ? { background: "linear-gradient(135deg,#E91E63,#F97316)" }
                  : {}
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
          <Calendar size={36} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">
            No bookings found for this filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((b) => (
            <div
              key={b.bookingId ?? b.id}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h4 className="font-bold text-neru-darkGray">
                      {b.service.name}
                    </h4>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-gray-400 text-xs mb-3">
                    Booking ID: {b.bookingId ?? b.id}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={11} className="text-neru-rose" />
                      <span>
                        Booked:{" "}
                        {b.createdAt
                          ? new Date(b.createdAt).toLocaleDateString("en-IN")
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CalendarCheck size={11} className="text-neru-rose" />
                      <span>Appt: {b.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={11} className="text-neru-rose" />
                      <span>{b.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User size={11} className="text-neru-rose" />
                      <span>TBA</span>
                    </div>
                  </div>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end gap-3 flex-shrink-0">
                  <p className="text-lg font-extrabold text-neru-darkGray">
                    ₹{b.pricing.finalPrice.toLocaleString()}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        toast({
                          title: "Booking Details",
                          description: `${b.service.name} on ${b.date} at ${b.time}. Amount: ₹${b.pricing.finalPrice.toLocaleString()}`,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neru-rose bg-neru-rose/8 hover:bg-neru-rose/15 transition-colors"
                    >
                      View Details
                    </button>
                    {[
                      "confirmed",
                      "pending_payment",
                      "partially_paid",
                    ].includes(b.status) && (
                      <button
                        onClick={() =>
                          toast({
                            title: "Reschedule Request",
                            description:
                              "Your reschedule request has been sent. We'll contact you shortly.",
                          })
                        }
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                      >
                        Reschedule
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderOffers = () => (
    <div className="space-y-5">
      <div>
        <h2
          className="text-2xl font-extrabold text-neru-darkGray"
          style={{ fontFamily: "'Playfair Display',serif" }}
        >
          Offers & Promotions
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Exclusive deals crafted just for you
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {activeOffers.length === 0 ? (
          <p className="col-span-2 text-center text-gray-400 text-sm py-8">
            No active offers right now. Check back soon!
          </p>
        ) : (
          activeOffers.map((o) => {
            const accent = (o as any).accent ?? "#E91E63";
            const tag = (o as any).tag ?? o.name.split(" ")[0];
            const pct =
              o.discountType === "percentage"
                ? `${o.discountValue}%`
                : `₹${o.discountValue}`;
            const expiry = o.endDate
              ? new Date(o.endDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "";
            return (
              <div
                key={o.offerId ?? o.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden"
              >
                <div
                  className="h-2"
                  style={{
                    background: `linear-gradient(90deg,${accent},${accent}88)`,
                  }}
                />
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span
                        className="inline-block text-xs font-bold px-2.5 py-1 rounded-full mb-2 text-white"
                        style={{ background: accent }}
                      >
                        {tag}
                      </span>
                      <h3 className="font-bold text-neru-darkGray">{o.name}</h3>
                    </div>
                    <div className="text-right">
                      <p
                        className="text-3xl font-extrabold"
                        style={{ color: accent }}
                      >
                        {pct}
                      </p>
                      <p className="text-xs text-gray-400 font-semibold -mt-1">
                        OFF
                      </p>
                    </div>
                  </div>
                  <p className="text-gray-500 text-sm mb-4 leading-relaxed">
                    {o.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Clock size={11} />
                      Expires: {expiry}
                    </div>
                    <Link
                      to="/booking"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white hover:opacity-90 transition-all shadow-sm"
                      style={{
                        background: `linear-gradient(135deg,${accent},${accent}cc)`,
                      }}
                    >
                      Claim Offer <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderLoyalty = () => {
    const pct = Math.round(
      Math.min((currentUser.points / currentUser.pointsForNext) * 100, 100),
    );
    const levels = [
      {
        name: "Silver",
        range: "0–500",
        perks: ["5% off all services", "Birthday offer", "Priority booking"],
        color: "#64748B",
        active: currentUser.level === "Silver",
      },
      {
        name: "Gold",
        range: "500–2000",
        perks: [
          "10% off all services",
          "Monthly surprise gift",
          "Dedicated beautician",
        ],
        color: "#D4A53F",
        active: currentUser.level === "Gold",
      },
      {
        name: "Platinum",
        range: "2000+",
        perks: [
          "20% off all services",
          "Free consultation",
          "VIP lounge access",
          "Home service option",
        ],
        color: "#E91E63",
        active: currentUser.level === "Platinum",
      },
    ];
    return (
      <div className="space-y-5">
        <div>
          <h2
            className="text-2xl font-extrabold text-neru-darkGray"
            style={{ fontFamily: "'Playfair Display',serif" }}
          >
            Loyalty Rewards
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Your beauty journey, beautifully rewarded
          </p>
        </div>
        <div
          className="rounded-2xl p-6 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg,#831843,#E91E63,#F97316)",
          }}
        >
          <div
            className="absolute -top-16 -right-16 w-56 h-56 rounded-full opacity-10"
            style={{
              background: "radial-gradient(circle,#FCD34D,transparent)",
            }}
          />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{
                  background: "rgba(212,165,63,0.25)",
                  border: "1.5px solid rgba(212,165,63,0.5)",
                }}
              >
                <Crown size={22} className="text-amber-300" />
              </div>
              <div>
                <p className="text-amber-300 text-xs font-bold uppercase tracking-wider">
                  {currentUser.level} Member
                </p>
                <p
                  className="text-white font-bold text-lg"
                  style={{ fontFamily: "'Playfair Display',serif" }}
                >
                  {currentUser.name}
                </p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-3xl font-extrabold text-white">
                  {currentUser.points.toLocaleString()}
                </p>
                <p className="text-white/50 text-xs">Total Points</p>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-white/60 mb-1.5">
                <span>{currentUser.level}</span>
                <span>
                  {pct}% to {currentUser.nextLevel}
                </span>
                <span>{currentUser.nextLevel}</span>
              </div>
              <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: "linear-gradient(90deg,#FFFFFF,#FFE4EC)",
                  }}
                />
              </div>
              <p className="text-white/50 text-xs mt-1.5">
                {currentUser.pointsForNext - currentUser.points} more points to
                reach {currentUser.nextLevel}
              </p>
            </div>
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {levels.map((lv) => (
            <div
              key={lv.name}
              className={`rounded-2xl p-5 border-2 transition-all ${lv.active ? "shadow-lg" : "border-gray-100"}`}
              style={{
                borderColor: lv.active ? lv.color : undefined,
                background: lv.active
                  ? `${lv.color}0A`
                  : isDark
                    ? "#26141c"
                    : "white",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Crown size={16} style={{ color: lv.color }} />
                <span className="font-bold text-sm" style={{ color: lv.color }}>
                  {lv.name}
                </span>
                {lv.active && (
                  <span
                    className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ background: lv.color }}
                  >
                    Current
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mb-3">{lv.range} points</p>
              <ul className="space-y-1.5">
                {lv.perks.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-2 text-xs text-gray-600"
                  >
                    <Check
                      size={11}
                      style={{ color: lv.color }}
                      className="flex-shrink-0"
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderRecommended = () => (
    <div className="space-y-5">
      <div>
        <h2
          className="text-2xl font-extrabold text-neru-darkGray"
          style={{ fontFamily: "'Playfair Display',serif" }}
        >
          Recommended For You
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Handpicked services based on your beauty journey
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {RECOMMENDED.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 overflow-hidden group"
          >
            <div
              className="h-32 flex items-center justify-center relative overflow-hidden"
              style={{
                background: isDark
                  ? "linear-gradient(135deg,#2A1520,#3A1A28)"
                  : "linear-gradient(135deg,#FFE4EC,#FFF1F5)",
              }}
            >
              <Sparkles
                size={40}
                className="text-neru-rose/20 group-hover:scale-110 transition-transform duration-300"
              />
              {r.badge && (
                <span
                  className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                  style={{
                    background: "linear-gradient(135deg,#E91E63,#F97316)",
                  }}
                >
                  {r.badge}
                </span>
              )}
            </div>
            <div className="p-5">
              <h3 className="font-bold text-neru-darkGray mb-1">{r.title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed mb-3">
                {r.desc}
              </p>
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-neru-rose text-lg">
                  {r.price}
                </p>
                <Link
                  to="/booking"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white hover:opacity-90 transition-all shadow-sm"
                  style={{
                    background: "linear-gradient(135deg,#E91E63,#F97316)",
                  }}
                >
                  Book Now <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTips = () => {
    const CAT_COLORS: Record<string, { bg: string; text: string }> = {
      Skincare: { bg: "#FFE4EC", text: "#E91E63" },
      "Bridal Makeup": { bg: "#FDF2F8", text: "#BE185D" },
      "Eye Makeup": { bg: "#EFF6FF", text: "#1D4ED8" },
      "Lip Care": { bg: "#FFF1F2", text: "#E11D48" },
      "Hair Care": { bg: "#F0FDF4", text: "#15803D" },
      "Nail Art": { bg: "#FFF7ED", text: "#C2410C" },
      "Festive Looks": { bg: "#FFFBEB", text: "#B45309" },
      "General Beauty": { bg: "#FFF1F5", text: "#E11D48" },
    };
    const cs = (cat: string) =>
      CAT_COLORS[cat] ?? { bg: "#F3F4F6", text: "#374151" };

    const displayList = tipsList.length ? tipsList : [];

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2
              className="text-2xl font-extrabold text-neru-darkGray"
              style={{ fontFamily: "'Playfair Display',serif" }}
            >
              Beauty Tips
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Expert beauty secrets from our professional artists
            </p>
          </div>
          <Link
            to="/beauty-tips"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-neru-rose hover:underline flex-shrink-0"
          >
            View All Tips <ArrowRight size={14} />
          </Link>
        </div>

        {/* Featured highlight — top 3 */}
        {featTips.length > 0 && (
          <div className="grid sm:grid-cols-3 gap-4">
            {featTips.map((tip) => {
              const c = cs(tip.category);
              return (
                <Link
                  key={tip.id}
                  to={`/beauty-tips/${tip.tipId || tip.id}`}
                  className="group relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col min-h-[220px]"
                >
                  {tip.coverImage ? (
                    <img
                      src={tip.coverImage}
                      alt={tip.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-rose-600 to-pink-600" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="relative z-10 mt-auto p-5">
                    <span
                      className="inline-block text-[10px] font-bold px-2.5 py-1 rounded-full mb-2"
                      style={{ background: c.bg, color: c.text }}
                    >
                      {tip.category}
                    </span>
                    <h3 className="text-white font-extrabold text-sm leading-snug line-clamp-2 mb-1">
                      {tip.title}
                    </h3>
                    <div className="flex items-center gap-2 text-white/60 text-[11px]">
                      <Clock size={10} /> {tip.readTime} min read
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* All tips grid */}
        {displayList.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
            <Lightbulb size={32} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">
              No beauty tips yet. Check back soon!
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayList.map((tip) => {
              const c = cs(tip.category);
              return (
                <Link
                  key={tip.id}
                  to={`/beauty-tips/${tip.tipId || tip.id}`}
                  className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col"
                >
                  {/* Cover */}
                  <div className="relative h-40 overflow-hidden bg-gradient-to-br from-rose-50 to-pink-50 flex-shrink-0">
                    {tip.coverImage ? (
                      <img
                        src={tip.coverImage}
                        alt={tip.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Lightbulb size={32} className="text-rose-200" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2">
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: c.bg, color: c.text }}
                      >
                        {tip.category}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex flex-col flex-1">
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1.5">
                      <Clock size={10} /> {tip.readTime} min read
                      <span>·</span>
                      <span>{formatDate(tip.createdAt)}</span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm leading-snug group-hover:text-neru-rose transition-colors line-clamp-2 mb-1.5">
                      {tip.title}
                    </h3>
                    <p className="text-gray-500 text-xs leading-relaxed line-clamp-2 flex-1">
                      {tip.excerpt}
                    </p>
                    <div className="flex items-center gap-1 mt-3 text-neru-rose text-xs font-bold group-hover:gap-2 transition-all">
                      Read Full Tip <ArrowRight size={12} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* CTA */}
        <div
          className="rounded-2xl p-6 text-center"
          style={{
            background: "linear-gradient(135deg,#831843,#E91E63,#F97316)",
          }}
        >
          <Sparkles size={22} className="text-amber-300 mx-auto mb-2" />
          <p className="font-bold text-white mb-1">Want more expert tips?</p>
          <p className="text-white/70 text-xs mb-4">
            Our full library has tips on skincare, bridal, festive looks and
            more
          </p>
          <Link
            to="/beauty-tips"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold hover:-translate-y-0.5 transition-all"
            style={{
              background: "var(--np-avatar)",
              color: "#5C0F2E",
            }}
          >
            Browse All Beauty Tips <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    );
  };

  const renderNotifications = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2
            className="text-2xl font-extrabold text-neru-darkGray"
            style={{ fontFamily: "'Playfair Display',serif" }}
          >
            Notifications
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            {unread > 0 ? `${unread} unread messages` : "All caught up!"}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => setReadIds(NOTIFS.map((n) => n.id))}
            className="text-xs font-semibold text-neru-rose bg-neru-rose/8 px-4 py-2 rounded-xl hover:bg-neru-rose/15 transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>
      <div className="space-y-3">
        {NOTIFS.map((n) => {
          const isRead = readIds.includes(n.id);
          const cfg = NOTIF_ICON[n.type] ?? NOTIF_ICON.announcement;
          const Icon = cfg.icon;
          return (
            <div
              key={n.id}
              onClick={() =>
                setReadIds((prev) =>
                  prev.includes(n.id) ? prev : [...prev, n.id],
                )
              }
              className={`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all duration-200 ${isRead ? "bg-white border-gray-100" : "bg-rose-50/40 border-neru-rose/15 hover:bg-rose-50/60"}`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.cls}`}
              >
                <Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={`text-sm font-bold ${isRead ? "text-gray-700" : "text-neru-darkGray"}`}
                  >
                    {n.title}
                  </p>
                  {!isRead && (
                    <span className="w-2 h-2 rounded-full bg-neru-rose flex-shrink-0" />
                  )}
                </div>
                <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">
                  {n.body}
                </p>
                <p className="text-gray-400 text-[10px] mt-1.5 flex items-center gap-1">
                  <Clock size={9} />
                  {n.time}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-5">
      <div>
        <h2
          className="text-2xl font-extrabold text-neru-darkGray"
          style={{ fontFamily: "'Playfair Display',serif" }}
        >
          My Profile
        </h2>
        <p className="text-gray-500 text-sm mt-1">
          Manage your personal information and account settings
        </p>
      </div>
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-white flex-shrink-0"
            style={{ background: "var(--np-avatar)" }}
          >
            {userInitials}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3
              className="font-extrabold text-xl text-neru-darkGray"
              style={{ fontFamily: "'Playfair Display',serif" }}
            >
              {profileForm.name}
            </h3>
            <p className="text-gray-500 text-sm">{profileForm.email}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-2">
              <span className="text-xs font-semibold px-3 py-1 rounded-full text-amber-700 bg-amber-50 flex items-center gap-1">
                <Crown size={10} />
                {currentUser.level} Member
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full text-rose-700 bg-rose-50 flex items-center gap-1">
                <Star size={10} />
                {currentUser.points.toLocaleString()} pts
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full text-gray-600 bg-gray-100">
                Member since {currentUser.memberSince}
              </span>
            </div>
          </div>
          <button
            onClick={() => setEditMode(!editMode)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-neru-rose border border-neru-rose/25 hover:bg-neru-rose hover:text-white transition-all flex-shrink-0"
          >
            <Edit size={14} /> {editMode ? "Cancel" : "Edit Profile"}
          </button>
        </div>
      </div>
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h4 className="font-bold text-neru-darkGray mb-5">
          Personal Information
        </h4>
        <div className="grid sm:grid-cols-2 gap-4">
          {(
            [
              { label: "Full Name", key: "name", icon: User, type: "text" },
              {
                label: "Email Address",
                key: "email",
                icon: Mail,
                type: "email",
              },
              { label: "Phone Number", key: "phone", icon: Phone, type: "tel" },
              { label: "Address", key: "address", icon: MapPin, type: "text" },
            ] as const
          ).map(({ label, key, icon: Icon, type }) => (
            <div key={key} className={key === "address" ? "sm:col-span-2" : ""}>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                {label}
              </label>
              {editMode ? (
                <div className="relative">
                  <Icon
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                  <input
                    type={type}
                    value={profileForm[key]}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, [key]: e.target.value }))
                    }
                    className="w-full pl-10 pr-4 h-11 rounded-xl border border-gray-200 bg-white text-sm text-neru-darkGray focus:outline-none focus:border-neru-rose/40 focus:ring-2 focus:ring-neru-rose/10 transition-all"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 text-sm text-neru-darkGray">
                  <Icon size={14} className="text-neru-rose flex-shrink-0" />
                  {profileForm[key] || (
                    <span className="text-gray-400">Not set</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        {editMode && (
          <div className="flex gap-3 mt-5">
            <button
              onClick={async () => {
                try {
                  const updated = await authApi.updateProfile(
                    currentUser.email,
                    profileForm.name,
                    profileForm.phone,
                    profileForm.address,
                  );
                  localStorage.setItem("neru-customer-auth", JSON.stringify(updated));
                  setCurrentUser(updated);
                  setProfileForm({
                    name: updated.name,
                    email: updated.email,
                    phone: updated.phone,
                    address: updated.address,
                  });
                  setEditMode(false);
                  toast({ title: "Profile Updated", description: "Your profile has been saved successfully." });
                } catch (err) {
                  toast({
                    title: "Update failed",
                    description: err instanceof Error ? err.message : "Please try again.",
                    variant: "destructive",
                  });
                }
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-all"
              style={{ background: "linear-gradient(135deg,#E91E63,#F97316)" }}
            >
              <Check size={14} /> Save Changes
            </button>
            <button
              onClick={() => setEditMode(false)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
              <Key size={16} className="text-neru-rose" />
            </div>
            <div>
              <p className="font-bold text-neru-darkGray text-sm">
                Password & Security
              </p>
              <p className="text-gray-400 text-xs">Keep your account safe</p>
            </div>
          </div>
          <button
            onClick={() =>
              toast({
                title: "Change Password",
                description: "Password reset link sent to your email address.",
              })
            }
            className="px-4 py-2 rounded-xl text-sm font-semibold text-neru-rose border border-neru-rose/25 hover:bg-neru-rose hover:text-white transition-all"
          >
            Change Password
          </button>
        </div>
      </div>
      <div className="bg-red-50 rounded-2xl p-5 border border-red-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-red-700 text-sm">Sign Out</p>
            <p className="text-red-400 text-xs">
              You will be returned to the login page
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  const renderServices = () => {
    const tabServices = allServices.filter(
      (s) => s.active && s.category === svcTab,
    );

    return (
      <div className="space-y-5">
        {/* Header */}
        <div>
          <h2
            className="text-2xl font-extrabold text-neru-darkGray"
            style={{ fontFamily: "'Playfair Display',serif" }}
          >
            Our Services
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Browse all beauty services — click any card to see full details and
            book instantly
          </p>
        </div>

        {/* Category tabs */}
        <div
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1 overflow-x-auto"
          style={{ scrollbarWidth: "none" }}
        >
          {SVC_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setSvcTab(t.key)}
              className="flex-shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
              style={
                svcTab === t.key
                  ? {
                      background: "linear-gradient(135deg,#E91E63,#F97316)",
                      color: "#fff",
                      boxShadow: "0 4px 12px rgba(232,51,111,0.25)",
                    }
                  : { color: "#6B7280" }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Cards grid */}
        {tabServices.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
            <Package size={32} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">
              No services in this category yet.
            </p>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {tabServices.map((svc) => (
                <div
                  key={svc.id}
                  className="group relative bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border border-gray-100"
                >
                  {/* Image — same height as public CategoryCard */}
                  <div className="h-56 overflow-hidden relative">
                    {svc.image ? (
                      <img
                        src={svc.image}
                        alt={svc.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-rose-50 to-pink-50 flex items-center justify-center">
                        <Image size={36} className="text-rose-200" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 bg-neru-gold text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                      {svc.price}
                    </span>
                    {(svc.images?.length ?? 0) > 1 && (
                      <span className="absolute top-3 right-3 bg-black/50 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Image size={9} /> {svc.images.length}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <h3 className="text-base font-bold text-neru-darkGray mb-2 group-hover:text-neru-rose transition-colors duration-200">
                      {svc.title}
                    </h3>
                    <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-2">
                      {svc.description}
                    </p>
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/service/${svc.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neru-rose hover:gap-2.5 transition-all duration-200 flex-1"
                      >
                        View Details{" "}
                        <ArrowRight
                          size={15}
                          className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </Link>
                      <Link
                        to={`/booking?category=${svc.category}&serviceType=${encodeURIComponent(svc.title)}&serviceId=${svc.id}`}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm hover:opacity-90 transition-all flex-shrink-0"
                        style={{
                          background: "var(--np-avatar)",
                        }}
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>

                  {/* Bottom accent bar */}
                  <div className="absolute bottom-0 left-0 h-0.5 w-0 bg-gradient-to-r from-neru-rose to-rose-400 group-hover:w-full transition-all duration-400 rounded-b-2xl" />
                </div>
              ))}
            </div>

            {/* Book CTA */}
            <div className="text-center pt-2">
              <Link
                to="/booking"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-full shadow-md hover:-translate-y-0.5 transition-all duration-200"
                style={{
                  background: "linear-gradient(135deg,#E91E63,#F97316)",
                }}
              >
                Book This Service <ArrowRight size={15} />
              </Link>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderSection = () => {
    switch (section) {
      case "overview":
        return renderOverview();
      case "bookings":
        return renderBookings();
      case "services":
        return renderServices();
      case "offers":
        return renderOffers();
      case "loyalty":
        return renderLoyalty();
      case "recommended":
        return renderRecommended();
      case "tips":
        return renderTips();
      case "notifications":
        return renderNotifications();
      case "profile":
        return renderProfile();
      default:
        return renderOverview();
    }
  };

  /* ══════════════════════════════════════════════════════════════════
     LAYOUT
  ══════════════════════════════════════════════════════════════════ */
  const sidebarUser = {
    name: currentUser.name,
    initials: userInitials,
    level: currentUser.level,
  };

  return (
    <div
      data-theme={isDark ? "dark" : "light"}
      className="neru-portal flex h-screen overflow-hidden"
    >
      {/* ── Desktop sidebar (≥1024px) ──────────────────────────────── */}
      <aside
        className="hidden lg:flex flex-col w-64 flex-shrink-0 h-full"
        style={{ background: "var(--np-sidebar)" }}
      >
        <SidebarNav active={section} onNav={nav} user={sidebarUser} onSignOut={handleSignOut} unread={unread} />
      </aside>

      {/* ── Tablet icon rail (768–1023px) ──────────────────────────── */}
      <aside
        className="hidden md:flex lg:hidden flex-col w-20 flex-shrink-0 h-full"
        style={{ background: "var(--np-sidebar)" }}
      >
        <SidebarNav active={section} onNav={nav} user={sidebarUser} onSignOut={handleSignOut} unread={unread} compact />
      </aside>

      {/* ── Mobile overlay ─────────────────────────────────────────── */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* ── Mobile drawer (<768px) ─────────────────────────────────── */}
      <aside
        aria-hidden={!menuOpen}
        className={`fixed top-0 left-0 h-full w-72 max-w-[85vw] z-40 md:hidden flex flex-col transition-transform duration-300 ease-out ${menuOpen ? "translate-x-0" : "-translate-x-full invisible"}`}
        style={{ background: "var(--np-sidebar)" }}
      >
        <button
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-lg bg-black/15 text-white hover:bg-black/25 transition-colors"
        >
          <X size={16} />
        </button>
        <div className="flex-1 min-h-0 pt-8">
          <SidebarNav active={section} onNav={nav} user={sidebarUser} onSignOut={handleSignOut} unread={unread} />
        </div>
      </aside>

      {/* ── Main column ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* ════════════════════════════════════════════════════════════
            MOBILE HEADER (<768px)
        ════════════════════════════════════════════════════════════ */}
        <header
          className={`md:hidden flex-shrink-0 z-20 border-b transition-shadow duration-300 ${scrolled ? "shadow-md" : ""}`}
          style={{
            background: isDark ? "rgba(31,18,25,0.96)" : "rgba(255,255,255,0.96)",
            borderColor: "var(--np-border)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          <div className={`flex items-center gap-2 px-4 transition-all duration-300 ${scrolled ? "h-14" : "h-16"}`}>
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="np-icon-btn !w-10 !h-10 !rounded-xl flex-shrink-0"
            >
              <Menu size={18} />
            </button>
            <div className="flex-1 min-w-0 flex items-center">
              <div
                className="rounded-xl"
                style={isDark ? { background: "#fff", padding: "3px 8px" } : undefined}
              >
                <img
                  src={neruLogo}
                  alt="Neru Beauty – Premium Salon"
                  className={`w-auto transition-all duration-300 ${scrolled ? "h-8" : "h-10"}`}
                />
              </div>
            </div>
            <button
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="np-icon-btn !w-10 !h-10 flex-shrink-0"
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              onClick={() => {
                setShowNotifPanel((v) => !v);
                setShowProfileMenu(false);
              }}
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="np-icon-btn !w-10 !h-10 flex-shrink-0"
            >
              <Bell size={17} />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white" style={{ background: "var(--np-gradient)" }}>
                  {unread}
                </span>
              )}
            </button>
            <button
              onClick={() => {
                setShowProfileMenu((v) => !v);
                setShowNotifPanel(false);
              }}
              aria-label="Account menu"
              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 shadow-sm"
              style={{ background: "var(--np-avatar)" }}
            >
              {userInitials}
            </button>
          </div>

          {/* Quick action chips */}
          <div className={`px-4 pb-3 gap-2 overflow-x-auto ${section === "overview" ? "hidden" : "flex"}`} style={{ scrollbarWidth: "none" }}>
            {(
              [
                { icon: Calendar, label: "Book Now", action: () => navigate("/booking"), primary: true },
                { icon: CalendarCheck, label: "Bookings", action: () => nav("bookings"), primary: false },
                { icon: Flower2, label: "Services", action: () => nav("services"), primary: false },
                { icon: Tag, label: "Offers", action: () => nav("offers"), primary: false },
                { icon: Phone, label: "Contact", action: () => navigate("/contact"), primary: false },
              ] as const
            ).map(({ icon: Icon, label, action, primary }) => (
              <button
                key={label}
                onClick={action}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-xs font-semibold transition-all active:scale-95 ${primary ? "np-btn-primary" : ""}`}
                style={
                  primary
                    ? undefined
                    : { background: "var(--np-soft)", color: "var(--np-pink)", border: "1px solid var(--np-border)" }
                }
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* ════════════════════════════════════════════════════════════
            DESKTOP / TABLET HEADER (≥768px)
        ════════════════════════════════════════════════════════════ */}
        <header
          className="hidden md:flex flex-shrink-0 items-center gap-4 px-6 lg:px-8 h-16 border-b relative z-20"
          style={{
            background: isDark ? "rgba(31,18,25,0.96)" : "rgba(255,255,255,0.96)",
            borderColor: "var(--np-border)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          <div className="flex-1 min-w-0">
            <h1 className="np-heading text-xl lg:text-[22px] font-bold leading-tight truncate">
              {NAV.find((n) => n.id === section)?.label ?? "Overview"}
            </h1>
            <p className="text-xs np-muted truncate">Neru Beauty – Customer Portal</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="np-icon-btn"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="relative" ref={desktopNotifRef}>
              <button
                onClick={() => setShowNotifPanel((v) => !v)}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                aria-expanded={showNotifPanel}
                className="np-icon-btn"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white" style={{ background: "var(--np-gradient)" }}>
                    {unread}
                  </span>
                )}
              </button>
              {showNotifPanel && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-[200] max-h-[480px] overflow-y-auto">
                  {renderNotifPanelContent()}
                </div>
              )}
            </div>

            <Link to="/booking" className="np-btn-primary inline-flex items-center gap-2 h-10 px-4 !text-[13px]">
              <Calendar size={15} />
              <span className="hidden lg:inline">Book Appointment</span>
              <span className="lg:hidden">Book</span>
            </Link>

            <div className="relative" ref={desktopProfileRef}>
              <button
                onClick={() => setShowProfileMenu((v) => !v)}
                aria-label="Account menu"
                aria-expanded={showProfileMenu}
                className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md hover:shadow-lg transition-shadow"
                style={{ background: "var(--np-avatar)" }}
              >
                {userInitials}
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-gray-100 z-[200] overflow-hidden">
                  {renderProfileDropdownContent()}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Scrollable content ──────────────────────────────────── */}
        <main ref={mainRef} className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="px-4 sm:px-6 lg:px-8 py-5 pb-28 md:pb-6 max-w-[1320px] mx-auto">
            <div className="animate-fade-in">{renderSection()}</div>
          </div>
        </main>

        {/* ════════════════════════════════════════════════════════════
            BOTTOM NAVIGATION (mobile only)
        ════════════════════════════════════════════════════════════ */}
        <nav
          aria-label="Quick navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-20 border-t shadow-lg"
          style={{
            background: isDark ? "rgba(31,18,25,0.97)" : "rgba(255,255,255,0.97)",
            borderColor: "var(--np-border)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          <div className="flex items-stretch">
            {(
              [
                { id: "overview", label: "Home", icon: Home },
                { id: "bookings", label: "Bookings", icon: Calendar },
                { id: "offers", label: "Offers", icon: Tag },
                { id: "loyalty", label: "Rewards", icon: Award },
                { id: "profile", label: "Profile", icon: User },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const isActive = section === id;
              return (
                <button
                  key={id}
                  onClick={() => nav(id)}
                  aria-current={isActive ? "page" : undefined}
                  className="flex-1 flex flex-col items-center justify-center gap-1 py-2.5 relative transition-all duration-200 active:scale-95"
                >
                  {isActive && (
                    <span
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full"
                      style={{ background: "var(--np-gradient)" }}
                    />
                  )}
                  <Icon
                    size={20}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    style={{ color: isActive ? "var(--np-pink)" : "var(--np-muted)" }}
                  />
                  <span
                    className="text-[10px] font-semibold leading-none"
                    style={{ color: isActive ? "var(--np-pink)" : "var(--np-muted)" }}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* ════════════════════════════════════════════════════════════
          MOBILE NOTIFICATION BOTTOM SHEET
      ════════════════════════════════════════════════════════════ */}
      {showNotifPanel && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowNotifPanel(false)} />
          <div
            ref={mobileNotifRef}
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[82vh] overflow-y-auto"
            style={{ animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)" }}
          >
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3" />
            {renderNotifPanelContent()}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
          MOBILE PROFILE MENU BOTTOM SHEET
      ════════════════════════════════════════════════════════════ */}
      {showProfileMenu && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowProfileMenu(false)} />
          <div
            ref={mobileProfileRef}
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl overflow-hidden"
            style={{ animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)" }}
          >
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-1" />
            {renderProfileDropdownContent()}
            <div className="h-safe-area pb-5" />
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
