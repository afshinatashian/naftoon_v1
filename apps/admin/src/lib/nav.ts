import {
  LayoutDashboard,
  FileText,
  Image as ImageIcon,
  Package,
  Wrench,
  MessageSquareQuote,
  HelpCircle,
  Users,
  MapPin,
  LineChart,
  CreditCard,
  Inbox,
  UserCog,
  Settings as SettingsIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  group: 'overview' | 'content' | 'commerce' | 'operations' | 'system';
  ready?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'overview', ready: true },

  { label: 'Articles', to: '/articles', icon: FileText, group: 'content', ready: true },
  { label: 'Media', to: '/media', icon: ImageIcon, group: 'content', ready: true },
  { label: 'Products', to: '/products', icon: Package, group: 'content', ready: true },
  { label: 'Services', to: '/services', icon: Wrench, group: 'content', ready: true },
  { label: 'Testimonials', to: '/testimonials', icon: MessageSquareQuote, group: 'content', ready: true },
  { label: 'FAQ', to: '/faq', icon: HelpCircle, group: 'content', ready: true },
  { label: 'Team', to: '/team', icon: Users, group: 'content', ready: true },
  { label: 'Locations', to: '/locations', icon: MapPin, group: 'content', ready: true },

  { label: 'Pricing', to: '/pricing', icon: LineChart, group: 'commerce', ready: true },
  { label: 'Subscriptions', to: '/subscriptions', icon: CreditCard, group: 'commerce', ready: true },

  { label: 'Inquiries', to: '/inquiries', icon: Inbox, group: 'operations', ready: true },

  { label: 'Users', to: '/users', icon: UserCog, group: 'system', ready: true },
  { label: 'Site Settings', to: '/settings', icon: SettingsIcon, group: 'system', ready: true },
];

export const GROUP_LABELS: Record<NavItem['group'], string> = {
  overview: 'Overview',
  content: 'Content',
  commerce: 'Commerce',
  operations: 'Operations',
  system: 'System',
};
