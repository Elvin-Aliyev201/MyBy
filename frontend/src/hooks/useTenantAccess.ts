import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { teamApi } from '@/api/teamApi';
import { TENANT_PERMISSIONS } from '@/types/api';

export function useTenantAccess(tenantId: string | null | undefined) {
  const accessQuery = useQuery({
    queryKey: ['tenant-access', tenantId],
    queryFn: () => teamApi.getMyAccess(tenantId!),
    enabled: Boolean(tenantId),
    staleTime: 60_000,
    retry: false,
  });

  const permissionsSet = useMemo(() => {
    const list = accessQuery.data?.permissions ?? [];
    return new Set(list);
  }, [accessQuery.data?.permissions]);

  const can = useCallback(
    (permission: string): boolean => {
      if (!accessQuery.data) return false;
      if (accessQuery.data.isOwner) return true;
      if (permissionsSet.has(permission)) return true;

      if (permission === TENANT_PERMISSIONS.CatalogRead) {
        return permissionsSet.has(TENANT_PERMISSIONS.CatalogManage);
      }
      if (permission === TENANT_PERMISSIONS.OrdersRead) {
        return permissionsSet.has(TENANT_PERMISSIONS.OrdersManage);
      }
      if (permission === TENANT_PERMISSIONS.StudioRead) {
        return permissionsSet.has(TENANT_PERMISSIONS.StudioManage);
      }
      return false;
    },
    [accessQuery.data, permissionsSet],
  );

  return {
    access: accessQuery.data ?? null,
    isOwner: Boolean(accessQuery.data?.isOwner),
    role: accessQuery.data?.role ?? '',
    permissions: accessQuery.data?.permissions ?? [],
    can,
    isLoading: accessQuery.isLoading,
    isError: accessQuery.isError,
  };
}
