export interface RouteTitle {
  pattern: string;
  title: string;
}

export const pathTitleMap: RouteTitle[] = [
  { pattern: '/', title: 'Android Device Streaming Demo' },
  { pattern: '/scheduler-health', title: 'Scheduler Health' },
  { pattern: '/ar-detection', title: 'AR Object Detection' },
  { pattern: '/model-training', title: 'Train YOLOv8 Model' },
  { pattern: '/hydroponic-system', title: 'hydro_system.page_title' },
  { pattern: '/projects/:projectId/settings', title: 'Project Settings' },
  { pattern: '/dashboard/products', title: 'products.page_title' },
  { pattern: '/dashboard/cms', title: 'post.page_header.title' },
  { pattern: '/billiard', title: 'billiard_tables.billiard_tables_title' },
  { pattern: '/billiard/sessions', title: 'billiard_tables.sessions_history_title' },
  { pattern: '/billiard/shifts', title: 'cashier.page_header.title' },
];