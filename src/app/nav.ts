import {
  LayoutDashboard,
  Building2,
  GitCompareArrows,
  ClipboardCheck,
  Wallet,
  BarChart3,
  FileText,
  Network,
  Satellite,
  Map,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  group: 'core' | 'analysis' | 'system';
};

export const navItems: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, group: 'core' },
  { to: '/explorer', label: 'Property Explorer', icon: Building2, group: 'core' },
  { to: '/reconciliation', label: 'Reconciliation', icon: GitCompareArrows, group: 'core' },
  { to: '/self-assessment', label: 'Self-Assessment', icon: ClipboardCheck, group: 'core' },
  { to: '/collection', label: 'Collection', icon: Wallet, group: 'core' },
  { to: '/gis', label: 'GIS Map', icon: Map, group: 'analysis' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, group: 'analysis' },
  { to: '/reporting', label: 'Reporting', icon: FileText, group: 'analysis' },
  { to: '/architecture', label: 'Architecture', icon: Network, group: 'system' },
  { to: '/imagery', label: 'Imagery', icon: Satellite, group: 'system' },
];
