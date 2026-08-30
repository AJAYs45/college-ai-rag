import { useQuery } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { fetchAnalyticsDashboard } from '@/services/analytics.service';

/**
 * ADMIN ONLY — the route is `require_role(ADMIN)`, so students and teachers get
 * a 403. The Analytics page is wrapped in <RoleRoute allow={['admin']} /> so the
 * request is never made by a role that cannot see it.
 */
export function useAnalyticsDashboard() {
  return useQuery({
    queryKey: qk.analytics.dashboard,
    queryFn: fetchAnalyticsDashboard,
    staleTime: 2 * 60_000,
  });
}
