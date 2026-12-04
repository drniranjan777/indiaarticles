export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

export const TOKEN_KEYS = {
  access: 'ia_access',
  refresh: 'ia_refresh',
} as const;
