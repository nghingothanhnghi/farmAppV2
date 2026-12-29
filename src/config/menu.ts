// src/config/menu.ts
import type { ComponentType } from 'react';

import {
  IconDeviceMobileCheck,
  IconCamera,
  IconBrain,
  IconPlant,
  IconUserShield,
  IconSportBillard,
  IconCheese,
  IconArticle,
  IconCalendarCheck,
  IconAnalyze,
  IconCashRegister,
  IconLayoutDashboard,
  IconArtboard,
  IconCarrot,
  IconCircleNumber1,
  IconTag,
  IconCategory2,
  IconPhotoVideo,
  IconListTree,
  IconBuildingBank,
  IconPackage,
  IconChartBar,
  IconDeviceDesktopAnalytics,
  IconBuilding,
  IconBuildingCommunity,
} from '@tabler/icons-react';

import { SUPER_ADMIN_ROLES } from './roleAccess';

export interface MenuItem {
  id: string;
  label: string;
  to?: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
  children?: MenuItem[];
  /** Tenant business module that must be enabled (billiard, hydro, cms, ...). super_admin sees everything. */
  module?: string;
  /** Permission in the selected tenant needed to see the item. Omit for everyone. */
  permission?: string;
  /** Role names, for platform-only items (super_admin). */
  roles?: string[];
}

export const menuItems: MenuItem[] = [
  {
    id: 'scheduler-health',
    label: 'Scheduler Health',
    icon: IconCalendarCheck,
    to: '/scheduler-health',
    permission: 'tenant.admin',
  },
  {
    id: 'devices-controller',
    module: 'android',
    label: 'Devices Controller',
    icon: IconDeviceMobileCheck,
    to: '/devices-controller',
  },

  {
    id: 'ar-detection',
    module: 'camera',
    label: 'AR Object Detection',
    icon: IconCamera,
    to: '/ar-detection',
  },

  {
    id: 'model-training',
    module: 'camera',
    roles: ['super_admin'],
    label: 'Train YOLOv8 Model',
    icon: IconBrain,
    to: '/model-training',
  },

  {
    id: 'hydroponic-system',
    module: 'hydro',
    label: `menu.portal.hydro_system.hydro_system_label`,
    icon: IconPlant,
    children: [
      {
        id: 'hydro-dashboard',
        label: 'menu.portal.hydro_system.dashboard',
        icon: IconLayoutDashboard,
        to: '/hydroponic-system',
      },
      {
        id: 'hydro-devices',
        label: 'menu.portal.hydro_system.devices',
        icon: IconArtboard,
        to: '/hydro-devices',
      },
      {
        id: 'hydro-batches',
        label: 'menu.portal.hydro_system.batches',
        icon: IconCarrot,
        to: '/dashboard/batches',
      },
    ],
  },

  {
    id: 'jackpot',
    module: 'jackpot',
    label: 'Jackpot',
    icon: IconCircleNumber1,
    to: '/jackpot',
  },

  {
    id: 'products',
    module: 'product',
    label: 'menu.portal.products.product_label',
    icon: IconCheese,
    to: '/dashboard/products',
  },

  {
    id: 'cms',
    module: 'cms',
    label: 'menu.portal.cms.cms_label',
    icon: IconArticle,
    children: [
      {
        id: 'cms-posts',
        label: 'menu.portal.cms.posts',
        icon: IconArticle,
        to: '/dashboard/cms',
      },
      {
        id: 'cms-categories',
        label: 'menu.portal.cms.categories',
        icon: IconCategory2,
        to: '/dashboard/cms/categories',
      },
      {
        id: 'cms-tags',
        label: 'menu.portal.cms.tags',
        icon: IconTag,
        to: '/dashboard/cms/tags',
      },
      {
        id: 'cms-media',
        label: 'menu.portal.cms.media',
        icon: IconPhotoVideo,
        to: '/dashboard/cms/media',
      },
      {
        id: 'cms-menus',
        label: 'menu.portal.cms.menus',
        icon: IconListTree,
        to: '/dashboard/cms/menus',
      },
    ],
  },
  {
    id: 'billiard',
    module: 'billiard',
    label: 'Billiard',
    icon: IconSportBillard,
    children: [
      {
        id: 'billiard-tables',
        label: 'menu.portal.billiard.tables',
        icon: IconArticle,
        to: '/billiard',
      },
      {
        id: 'billiard-bank-inbox',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.bank_inbox',
        icon: IconCategory2,
        to: '/billiard/bank-inbox',
      },
      {
        id: 'billiard-bank-account',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.bank_account',
        icon: IconBuildingBank,
        to: '/billiard/bank-account',
      },
      {
        id: 'billiard-reports',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.reports',
        icon: IconChartBar,
        to: '/billiard/reports',
      },
      {
        id: 'billiard-pricing-rules',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.pricing_rules',
        icon: IconTag,
        to: '/billiard/pricing-rules',
      },
      {
        id: 'billiard-packages',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.packages',
        icon: IconPackage,
        to: '/billiard/packages',
      },
      {
        id: 'billiard-shifts',
        label: 'menu.portal.billiard.shifts',
        icon: IconCashRegister,
        to: '/billiard/shifts',
      },
      {
        id: 'billiard-controllers',
        permission: 'billiard.manage',
        label: 'menu.portal.billiard.controllers',
        icon: IconDeviceDesktopAnalytics,
        to: '/billiard/controllers',
      }
    ],
  },
  {
    id: 'users',
    permission: 'members.manage',
    label: 'Users',
    icon: IconUserShield,
    to: '/users',
  },
  {
    id: 'my-tenant',
    label: 'tenant.menu.my_tenant',
    icon: IconBuilding,
    to: '/tenant',
  },
  {
    id: 'tenants',
    label: 'tenant.menu.tenants',
    icon: IconBuildingCommunity,
    to: '/tenants',
    roles: ['super_admin'],
  },

  {
    id: 'migration',
    module: 'data_pipeline',
    label: 'Data Migration',
    icon: IconAnalyze,
    to: '/migrate',
  },

  {
    id: 'payments',
    module: 'payments',
    label: 'Payments',
    icon: IconCashRegister,
    to: '/payments',
    roles: SUPER_ADMIN_ROLES,
  },
];