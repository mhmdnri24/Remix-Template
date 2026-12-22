export type UserStatus = "ACTIVE" | "INACTIVE" | "LOCKED";
export type UserRbacRole = { id: string; code: string; name: string };
export type UserRbacUser = { id: string; membershipId: string; fullName: string; username: string; email: string; phone: string; status: UserStatus; createdAt: string; roles: UserRbacRole[] };
export type UserRbacPermission = { id: string; code: string; name: string; module: string; description: string };
export type UserRbacRoleRow = { id: string; code: string; name: string; description: string; isSystem: boolean; isActive: boolean; userCount: number; assignedUsers: { id: string; fullName: string; email: string }[]; permissionIds: string[]; permissionCount: number };
