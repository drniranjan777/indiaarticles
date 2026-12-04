import { correlationMiddleware } from './correlation.middleware';

describe('correlationMiddleware', () => {
  it('generates an id when none is provided and echoes it in the response', () => {
    const req: any = { headers: {} };
    const res: any = { setHeader: jest.fn() };
    const next = jest.fn();

    correlationMiddleware(req, res, next);

    expect(req.id).toBeTruthy();
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', req.id);
    expect(next).toHaveBeenCalled();
  });

  it('reuses an incoming x-request-id', () => {
    const req: any = { headers: { 'x-request-id': 'abc-123' } };
    const res: any = { setHeader: jest.fn() };

    correlationMiddleware(req, res, jest.fn());

    expect(req.id).toBe('abc-123');
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', 'abc-123');
  });
});
