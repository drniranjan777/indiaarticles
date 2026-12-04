import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function mockContext(roles: string[]): any {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user: { roles } }) }),
    getHandler: () => null,
    getClass: () => null,
  };
}

function makeGuard(required?: string[]): RolesGuard {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(required),
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('allows when no roles are required', () => {
    expect(makeGuard(undefined).canActivate(mockContext([]))).toBe(true);
  });

  it('allows when the user has one of the required roles', () => {
    expect(makeGuard(['admin']).canActivate(mockContext(['editor', 'admin']))).toBe(true);
  });

  it('throws Forbidden when the user lacks every required role', () => {
    expect(() => makeGuard(['admin']).canActivate(mockContext(['editor']))).toThrow(
      ForbiddenException,
    );
  });
});
