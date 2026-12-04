import { HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

function makeRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function host(req: any, res: any): any {
  return { switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }) };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('wraps an HttpException into a safe envelope with the request id', () => {
    const res = makeRes();
    filter.catch(
      new HttpException('Nope', HttpStatus.BAD_REQUEST),
      host({ method: 'GET', url: '/x', id: 'req-1' }, res),
    );
    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.statusCode).toBe(400);
    expect(body.requestId).toBe('req-1');
    expect(body.message).toBe('Nope');
    expect(body.path).toBe('/x');
  });

  it('maps an unknown error to 500 without leaking internals', () => {
    const res = makeRes();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    filter.catch(new Error('secret stack'), host({ method: 'GET', url: '/y', id: 'req-2' }, res));
    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.message).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('secret stack');
  });
});
