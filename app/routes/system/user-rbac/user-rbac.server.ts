import { db } from "../../../../src/prisma/db";
import { hashPassword } from "../../../.server/auth";

const p = db.orm.public;

export async function getUserRbacData(companyId: string, search = "") {
  const q = search.trim().toLowerCase();
  const memberships = await p.UserCompany.where({ companyId, isActive: true }).all();
  const users = [];
  for (const membership of memberships) {
    const user = await p.AppUser.where({ id: membership.userId }).first();
    if (!user || (q && ![user.fullName, user.email, user.username ?? ""].some(v => v.toLowerCase().includes(q)))) continue;
    const links = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
    const roles = [];
    for (const link of links) {
      const role = await p.Role.where({ id: link.roleId, companyId }).first();
      if (role) roles.push({ id: role.id, code: role.roleCode, name: role.roleName });
    }
    users.push({ id: user.id, membershipId: membership.id, fullName: user.fullName, username: user.username ?? "", email: user.email, phone: user.phone ?? "", status: user.status, createdAt: user.createdAt.toISOString(), roles });
  }
  const roleRecords = await p.Role.where({ companyId }).all();
  const roles = [];
  for (const role of roleRecords) {
    if (q && ![role.roleName, role.roleCode, role.description ?? ""].some(v => v.toLowerCase().includes(q))) continue;
    const assignments = await p.UserRole.where({ roleId: role.id, isActive: true }).all();
    const permissionLinks = await p.RolePermission.where({ roleId: role.id }).all();
    const assignedUsers = [];
    for (const assignment of assignments) {
      const membership = await p.UserCompany.where({ id: assignment.userCompanyId, companyId, isActive: true }).first();
      if (!membership) continue;
      const user = await p.AppUser.where({ id: membership.userId }).first();
      if (user) assignedUsers.push({ id: user.id, fullName: user.fullName, email: user.email });
    }
    roles.push({ id: role.id, code: role.roleCode, name: role.roleName, description: role.description ?? "", isSystem: role.isSystem, isActive: role.isActive, userCount: assignedUsers.length, assignedUsers, permissionIds: permissionLinks.map(x => x.permissionId), permissionCount: permissionLinks.length });
  }
  const permissionRecords = await p.Permission.all();
  const permissions = permissionRecords.map(x => ({ id: x.id, code: x.permissionCode, name: x.permissionName, module: x.moduleCode, description: x.description ?? "" })).sort((a,b) => a.module.localeCompare(b.module) || a.code.localeCompare(b.code));
  return { users, roles, permissions };
}

export async function getUserDetail(companyId: string, userId: string) {
  const user = await p.AppUser.where({ id: userId }).first();
  if (!user) return null;
  const membership = await p.UserCompany.where({ userId, companyId, isActive: true }).first();
  if (!membership) return null;
  const links = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
  const roles = [];
  const effective = new Map<string, { code: string; name: string; module: string }>();
  for (const link of links) {
    const role = await p.Role.where({ id: link.roleId, companyId }).first();
    if (!role || !role.isActive) continue;
    const permissions = await p.RolePermission.where({ roleId: role.id }).all();
    const items = [];
    for (const rp of permissions) {
      const permission = await p.Permission.where({ id: rp.permissionId }).first();
      if (permission) {
        items.push({ id: permission.id, code: permission.permissionCode, name: permission.permissionName, module: permission.moduleCode });
        effective.set(permission.permissionCode, { code: permission.permissionCode, name: permission.permissionName, module: permission.moduleCode });
      }
    }
    roles.push({ id: role.id, code: role.roleCode, name: role.roleName, description: role.description ?? "", permissions: items });
  }
  return { id: user.id, fullName: user.fullName, username: user.username ?? "", email: user.email, phone: user.phone ?? "", status: user.status, createdAt: user.createdAt.toISOString(), updatedAt: user.updatedAt.toISOString(), roles, effectivePermissions: Array.from(effective.values()).sort((a,b)=>a.module.localeCompare(b.module)||a.code.localeCompare(b.code)) };
}

export async function saveUser(companyId: string, actorId: string, actorRoles: string[], input: { id?: string; fullName: string; username: string | null; email: string; phone: string | null; password?: string; confirmPassword?: string; roleIds?: string[] }) {
  const email = input.email.trim().toLowerCase();
  if (!input.fullName.trim()) return { success: false, message: "Nama lengkap wajib diisi." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, message: "Format email tidak valid." };
  if (input.username && !/^[a-zA-Z0-9._-]{3,80}$/.test(input.username.trim())) return { success: false, message: "Username minimal 3 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung." };
  const duplicateEmail = await p.AppUser.where({ email }).first();
  if (duplicateEmail && duplicateEmail.id !== input.id) return { success: false, message: "Email sudah digunakan." };
  if (input.username) {
    const duplicateUsername = await p.AppUser.where({ username: input.username.trim().toLowerCase() }).first();
    if (duplicateUsername && duplicateUsername.id !== input.id) return { success: false, message: "Username sudah digunakan." };
  }
  const validRoles = [];
  if (input.roleIds !== undefined) {
    for (const id of [...new Set(input.roleIds)]) {
      const role = await p.Role.where({ id, companyId, isActive: true }).first();
      if (!role) return { success: false, message: "Role tidak valid untuk company aktif." };
      if (role.isSystem && !actorRoles.includes("SUPER_ADMIN")) {
        const existingMembership = input.id ? await p.UserCompany.where({ userId: input.id, companyId, isActive: true }).first() : null;
        const existingAssignment = existingMembership ? await p.UserRole.where({ userCompanyId: existingMembership.id, roleId: role.id, isActive: true }).first() : null;
        if (!existingAssignment) return { success: false, message: "Hanya Super Administrator yang dapat menetapkan system role." };
      }
      validRoles.push(role);
    }
  }
  let userId = input.id;
  if (userId) {
    const membership = await p.UserCompany.where({ userId, companyId, isActive: true }).first();
    if (!membership) return { success: false, message: "User tidak ditemukan pada company aktif." };
    if (input.roleIds !== undefined && !actorRoles.includes("SUPER_ADMIN")) {
      const existingLinks = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
      for (const link of existingLinks) { const existingRole = await p.Role.where({ id: link.roleId, companyId }).first(); if (existingRole?.isSystem && !validRoles.some(role => role.id === existingRole.id)) return { success: false, message: "Hanya Super Administrator yang dapat melepas system role." }; }
    }
    if (input.id === actorId && input.roleIds !== undefined) {
      const currentLinks = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
      const currentRoles = [];
      for (const link of currentLinks) { const role = await p.Role.where({ id: link.roleId, companyId }).first(); if (role) currentRoles.push(role); }
      if (currentRoles.some(role => role.roleCode === "SUPER_ADMIN") && !validRoles.some(role => role.roleCode === "SUPER_ADMIN")) {
        const adminRole = currentRoles.find(role => role.roleCode === "SUPER_ADMIN");
        const assignments = adminRole ? await p.UserRole.where({ roleId: adminRole.id, isActive: true }).all() : [];
        let otherAdmins = 0;
        for (const assignment of assignments) { const uc = await p.UserCompany.where({ id: assignment.userCompanyId, companyId, isActive: true }).first(); if (uc && uc.userId !== actorId && await p.AppUser.where({ id: uc.userId, status: "ACTIVE" }).first()) otherAdmins++; }
        if (!otherAdmins) return { success: false, message: "Anda tidak dapat melepas role Super Administrator terakhir dari akun sendiri." };
      }
    }
    await db.transaction(async tx => {
      await tx.orm.public.AppUser.where({ id: userId! }).updateFirst({ fullName: input.fullName.trim(), username: input.username?.trim().toLowerCase() || null, email, phone: input.phone?.trim() || null });
      if (input.roleIds !== undefined) {
        const current = await tx.orm.public.UserRole.where({ userCompanyId: membership.id }).all();
        for (const link of current) if (!validRoles.some(r => r.id === link.roleId)) await tx.orm.public.UserRole.where({ id: link.id }).updateFirst({ isActive: false });
        for (const role of validRoles) {
          const old = current.find(x => x.roleId === role.id);
          if (old) await tx.orm.public.UserRole.where({ id: old.id }).updateFirst({ isActive: true, expiresAt: null });
          else await tx.orm.public.UserRole.create({ userCompanyId: membership.id, roleId: role.id, scope: "COMPANY", isActive: true });
        }
      }
    });
  } else {
    if (!input.password || input.password.length < 10) return { success: false, message: "Password minimal 10 karakter." };
    if (input.password !== input.confirmPassword) return { success: false, message: "Konfirmasi password tidak sama." };
    await db.transaction(async tx => {
      const user = await tx.orm.public.AppUser.create({ fullName: input.fullName.trim(), username: input.username?.trim().toLowerCase() || null, email, phone: input.phone?.trim() || null, passwordHash: hashPassword(input.password!), status: "ACTIVE", mustChangePassword: true, failedLoginCount: 0 });
      userId = user.id;
      const membership = await tx.orm.public.UserCompany.create({ userId: user.id, companyId, isDefault: false, isActive: true });
      for (const role of validRoles) await tx.orm.public.UserRole.create({ userCompanyId: membership.id, roleId: role.id, scope: "COMPANY", isActive: true });
    });
  }
  return { success: true, message: input.id ? "User berhasil diperbarui." : "User berhasil dibuat." };
}

export async function setUserStatus(companyId: string, actorId: string, userId: string, status: "ACTIVE" | "INACTIVE") {
  if (actorId === userId && status === "INACTIVE") return { success: false, message: "Anda tidak dapat menonaktifkan akun sendiri." };
  const membership = await p.UserCompany.where({ userId, companyId, isActive: true }).first();
  if (!membership) return { success: false, message: "User tidak ditemukan pada company aktif." };
  const user = await p.AppUser.where({ id: userId }).first();
  if (!user) return { success: false, message: "User tidak ditemukan." };
  if (status === "INACTIVE") {
    const links = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
    for (const link of links) {
      const role = await p.Role.where({ id: link.roleId, companyId }).first();
      if (role?.roleCode === "SUPER_ADMIN") {
        const otherLinks = await p.UserRole.where({ roleId: role.id, isActive: true }).all();
        let activeAdmins = 0;
        for (const other of otherLinks) {
          const uc = await p.UserCompany.where({ id: other.userCompanyId, companyId, isActive: true }).first();
          if (!uc || uc.userId === userId) continue;
          const otherUser = await p.AppUser.where({ id: uc.userId, status: "ACTIVE" }).first();
          if (otherUser) activeAdmins++;
        }
        if (activeAdmins === 0) return { success: false, message: "Tidak dapat menonaktifkan satu-satunya Super Administrator aktif." };
      }
    }
  }
  await p.AppUser.where({ id: userId }).updateFirst({ status });
  if (status === "INACTIVE") {
    const sessions = await p.UserSession.where({ userId, status: "ACTIVE" }).all();
    for (const session of sessions) await p.UserSession.where({ id: session.id }).updateFirst({ status: "REVOKED", revokedAt: new Date() });
  }
  return { success: true, message: status === "ACTIVE" ? "User diaktifkan." : "User dinonaktifkan dan session aktif dicabut." };
}

export async function resetUserPassword(companyId: string, userId: string, password: string) {
  const membership = await p.UserCompany.where({ userId, companyId, isActive: true }).first();
  if (!membership) return { success: false, message: "User tidak ditemukan pada company aktif." };
  if (password.length < 10) return { success: false, message: "Password minimal 10 karakter." };
  await p.AppUser.where({ id: userId }).updateFirst({ passwordHash: hashPassword(password), passwordChangedAt: new Date(), mustChangePassword: true, failedLoginCount: 0, lockedUntil: null });
  const sessions = await p.UserSession.where({ userId, status: "ACTIVE" }).all();
  for (const session of sessions) await p.UserSession.where({ id: session.id }).updateFirst({ status: "REVOKED", revokedAt: new Date() });
  return { success: true, message: "Password direset. Seluruh session aktif telah dicabut." };
}

export async function saveRole(companyId: string, input: { id?: string; name: string; code: string; description: string; permissionIds?: string[] }) {
  const code = input.code.trim().toUpperCase();
  if (!input.name.trim()) return { success: false, message: "Nama role wajib diisi." };
  if (!/^[A-Z0-9_-]{2,50}$/.test(code)) return { success: false, message: "Kode role harus 2-50 karakter: huruf, angka, _ atau -." };
  const duplicate = await p.Role.where({ companyId, roleCode: code }).first();
  if (duplicate && duplicate.id !== input.id) return { success: false, message: "Role code sudah digunakan." };
  const uniqueIds = input.permissionIds === undefined ? undefined : [...new Set(input.permissionIds)];
  for (const id of uniqueIds ?? []) if (!(await p.Permission.where({ id }).first())) return { success: false, message: "Permission tidak valid." };
  if (input.id) {
    const role = await p.Role.where({ id: input.id, companyId }).first();
    if (!role) return { success: false, message: "Role tidak ditemukan." };
    if (role.isSystem) return { success: false, message: "System role tidak dapat diubah melalui halaman ini." };
    await db.transaction(async tx => {
      await tx.orm.public.Role.where({ id: role.id, companyId }).updateFirst({ roleName: input.name.trim(), roleCode: code, description: input.description.trim() || null });
      if (uniqueIds !== undefined) {
        const old = await tx.orm.public.RolePermission.where({ roleId: role.id }).all();
        for (const link of old) if (!uniqueIds.includes(link.permissionId)) await tx.orm.public.RolePermission.where({ id: link.id }).deleteFirst();
        for (const id of uniqueIds) if (!old.some(x => x.permissionId === id)) await tx.orm.public.RolePermission.create({ roleId: role.id, permissionId: id });
      }
    });
  } else {
    await db.transaction(async tx => {
      const role = await tx.orm.public.Role.create({ companyId, roleCode: code, roleName: input.name.trim(), description: input.description.trim() || null, isSystem: false, isActive: true });
      for (const id of uniqueIds ?? []) await tx.orm.public.RolePermission.create({ roleId: role.id, permissionId: id });
    });
  }
  return { success: true, message: input.id ? "Role berhasil diperbarui." : "Role berhasil dibuat." };
}

export async function deleteRole(companyId: string, roleId: string) {
  const role = await p.Role.where({ id: roleId, companyId }).first();
  if (!role) return { success: false, message: "Role tidak ditemukan." };
  if (role.isSystem) return { success: false, message: "System role tidak dapat dihapus." };
  const users = await p.UserRole.where({ roleId }).all();
  if (users.length) return { success: false, message: "Role masih memiliki riwayat assignment user. Role tidak dapat dihapus; nonaktifkan jika tidak lagi digunakan." };
  const links = await p.RolePermission.where({ roleId }).all();
  await db.transaction(async tx => {
    for (const link of links) await tx.orm.public.RolePermission.where({ id: link.id }).deleteFirst();
    await tx.orm.public.Role.where({ id: roleId, companyId }).deleteFirst();
  });
  return { success: true, message: "Role berhasil dihapus." };
}

export async function setRoleStatus(companyId: string, roleId: string, isActive: boolean) {
  const role = await p.Role.where({ id: roleId, companyId }).first();
  if (!role) return { success: false, message: "Role tidak ditemukan." };
  if (role.isSystem) return { success: false, message: "System role tidak dapat dinonaktifkan." };
  await p.Role.where({ id: roleId, companyId }).updateFirst({ isActive });
  return { success: true, message: isActive ? "Role diaktifkan." : "Role dinonaktifkan. Hak akses role ini tidak lagi efektif." };
}

export async function assignUserRoles(companyId: string, actorId: string, userId: string, roleIds: string[], actorRoles: string[]) {
  const membership = await p.UserCompany.where({ userId, companyId, isActive: true }).first();
  if (!membership) return { success: false, message: "User tidak ditemukan pada company aktif." };
  const roles = [];
  for (const id of [...new Set(roleIds)]) {
    const role = await p.Role.where({ id, companyId, isActive: true }).first();
    if (!role) return { success: false, message: "Role tidak valid atau nonaktif." };
    if (role.isSystem && !actorRoles.includes("SUPER_ADMIN")) {
      const existing = await p.UserRole.where({ userCompanyId: membership.id, roleId: role.id, isActive: true }).first();
      if (!existing) return { success: false, message: "Hanya Super Administrator yang dapat menetapkan system role." };
    }
    roles.push(role);
  }
  const current = await p.UserRole.where({ userCompanyId: membership.id, isActive: true }).all();
  const currentRoles = [];
  for (const link of current) {
    const role = await p.Role.where({ id: link.roleId, companyId }).first();
    if (role) currentRoles.push(role);
  }
  if (!actorRoles.includes("SUPER_ADMIN") && currentRoles.some(currentRole => currentRole.isSystem && !roles.some(nextRole => nextRole.id === currentRole.id))) return { success: false, message: "Hanya Super Administrator yang dapat melepas system role." };
  if (userId === actorId && currentRoles.some(r=>r.roleCode==="SUPER_ADMIN") && !roles.some(r=>r.roleCode==="SUPER_ADMIN")) {
    const adminRole = currentRoles.find(r=>r.roleCode==="SUPER_ADMIN");
    const assignments = adminRole ? await p.UserRole.where({ roleId: adminRole.id, isActive: true }).all() : [];
    let otherAdmins = 0;
    for (const assignment of assignments) { const uc = await p.UserCompany.where({ id: assignment.userCompanyId, companyId, isActive: true }).first(); if (uc && uc.userId !== actorId && await p.AppUser.where({ id: uc.userId, status: "ACTIVE" }).first()) otherAdmins++; }
    if (!otherAdmins) return { success: false, message: "Anda tidak dapat melepas role Super Administrator terakhir dari akun sendiri." };
  }
  await db.transaction(async tx => {
    const all = await tx.orm.public.UserRole.where({ userCompanyId: membership.id }).all();
    for (const link of all) if (!roles.some(r=>r.id===link.roleId)) await tx.orm.public.UserRole.where({ id: link.id }).updateFirst({ isActive: false });
    for (const role of roles) {
      const old = all.find(x=>x.roleId===role.id);
      if (old) await tx.orm.public.UserRole.where({ id: old.id }).updateFirst({ isActive: true, expiresAt: null });
      else await tx.orm.public.UserRole.create({ userCompanyId: membership.id, roleId: role.id, scope: "COMPANY", isActive: true });
    }
  });
  return { success: true, message: "Role user berhasil diperbarui." };
}
