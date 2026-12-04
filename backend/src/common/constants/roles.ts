export const RoleName = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  EDITOR: 'editor',
  FINANCIAL_EDITOR: 'financial_editor',
  REVIEWER: 'reviewer',
  ANALYST: 'analyst',
} as const;

export type RoleNameValue = (typeof RoleName)[keyof typeof RoleName];
