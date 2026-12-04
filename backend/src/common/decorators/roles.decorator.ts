import { SetMetadata } from '@nestjs/common';
import { RoleNameValue } from '../constants/roles';

export const ROLES_KEY = 'roles';

/** Restricts a route to users holding at least one of the given roles. */
export const Roles = (...roles: RoleNameValue[]) => SetMetadata(ROLES_KEY, roles);
