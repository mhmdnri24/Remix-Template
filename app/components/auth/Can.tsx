import type { ReactNode } from "react";
import { useRouteLoaderData } from "react-router";
import type { loader as protectedLoader } from "~/routes/protected";

export function useAuthUser() {
  const data = useRouteLoaderData<typeof protectedLoader>("routes/protected");
  return data?.user ?? null;
}

export function useCan() {
  const user = useAuthUser();

  const can = (permissionCode: string) => {
    if (!user) return false;
    if (user.roles.includes("SUPER_ADMIN")) return true;
    return user.permissions.includes(permissionCode);
  };

  const canAny = (permissionCodes: string[]) => {
    if (!user) return false;
    if (user.roles.includes("SUPER_ADMIN")) return true;
    return permissionCodes.some((code) => user.permissions.includes(code));
  };

  const hasRole = (roleCode: string) => {
    if (!user) return false;
    return user.roles.includes(roleCode);
  };

  return { user, can, canAny, hasRole };
}

type CanProps = {
  permission?: string;
  anyOf?: string[];
  role?: string;
  fallback?: ReactNode;
  children: ReactNode;
};

export function Can({ permission, anyOf, role, fallback = null, children }: CanProps) {
  const { can, canAny, hasRole } = useCan();

  if (role && !hasRole(role)) return <>{fallback}</>;
  if (permission && !can(permission)) return <>{fallback}</>;
  if (anyOf && !canAny(anyOf)) return <>{fallback}</>;

  return <>{children}</>;
}