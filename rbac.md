// Wajib punya SEMUA permission di array
const user = await requirePermission(request, [
  "PURCHASING_PR_VIEW",
  "PURCHASING_PR_APPROVE",
]);

// Wajib punya SALAH SATU permission di array
const actionUser = await requirePermission(
  request,
  ["PURCHASING_PR_CREATE", "PURCHASING_PR_EDIT"],
  "any",
);