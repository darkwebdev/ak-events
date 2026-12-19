import {
  AccountApiError,
  describeAccountError,
  describeAccountFailure,
} from '../../src/client/utils/accountErrors.js';
import { fetchAccountData } from '../../src/client/utils/arkCharsApi.js';

const AUTH = { channelUid: 'u', yostarToken: 't', server: 'en' };

describe('describeAccountError', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('a rejected saved login offers to log in again', () => {
    // What ak-account answers for an expired or replaced token, verbatim.
    const info = describeAccountError(new Error('Arkprts error.'), 'fetch');
    expect(info.title).toBe("The game didn't accept your saved login.");
    expect(info.action).toBe('reconnect');
    expect(info.detail).toBe('Arkprts error.');
  });

  test("the game's real rejection (once ak-account passes it through) offers to log in again", () => {
    const info = describeAccountError(new Error('[400] {"message": "verify fail"}'), 'fetch');
    expect(info.action).toBe('reconnect');
  });

  test('no answer from the server says so and offers a retry', () => {
    const info = describeAccountError(new TypeError('Failed to fetch'), 'fetch');
    expect(info.title).toBe("Can't reach the account server.");
    expect(info.action).toBe('retry');
  });

  test('an HTTP failure names the status and offers a retry', () => {
    const info = describeAccountError(new AccountApiError('http', 'HTTP 503', 503), 'fetch');
    expect(info.title).toBe("The account server isn't responding (error 503).");
    expect(info.action).toBe('retry');
  });

  test('rate limiting asks the player to wait', () => {
    expect(describeAccountError(new AccountApiError('http', 'HTTP 429', 429), 'fetch').title).toBe(
      'Too many requests.'
    );
  });

  test('a schema mismatch asks for a reload', () => {
    const info = describeAccountError(new Error("Cannot query field 'x' on type 'Y'."), 'fetch');
    expect(info.action).toBe('reload');
  });

  test('anything else on fetch still offers a retry', () => {
    const info = describeAccountError(new Error('boom'), 'fetch');
    expect(info.title).toBe("Couldn't load your account data.");
    expect(info.action).toBe('retry');
  });
});

describe('describeAccountFailure', () => {
  // Yostar's failure bodies, as ak-account passes them through.
  const badEmail =
    '{"Code": 100400, "Data": {}, "Msg": "客户端参数有误:Key: \'SendEmail.Account\' Error:Field validation for \'Account\' failed on the \'email\' tag"}';
  const badCode = '{"Code": 100303, "Data": {}, "Msg": "获取授权信息失败,错误代码:%!d(string=3)"}';

  test('an invalid email address points at the email field', () => {
    const info = describeAccountFailure(badEmail, 'sendCode');
    expect(info.title).toBe("That email address wasn't accepted.");
    expect(info.action).toBeNull();
  });

  test('a wrong or expired code offers a new one', () => {
    const info = describeAccountFailure(badCode, 'verifyCode');
    expect(info.title).toBe("That code didn't work.");
    expect(info.action).toBe('resend');
    expect(info.detail).toBe(badCode);
  });
});

describe('graphql client errors', () => {
  afterEach(() => vi.unstubAllGlobals());

  test("a non-JSON answer (Cloud Run's 503 page) becomes an HTTP error", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 503,
        json: async () => {
          throw new SyntaxError('Unexpected token <');
        },
      }))
    );
    const err = await fetchAccountData(AUTH).catch((e) => e);
    expect(err).toBeInstanceOf(AccountApiError);
    expect(err.kind).toBe('http');
    expect(err.status).toBe(503);
  });

  test('a request that never got an answer becomes a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );
    const err = await fetchAccountData(AUTH).catch((e) => e);
    expect(err).toBeInstanceOf(AccountApiError);
    expect(err.kind).toBe('network');
  });

  test("the API's own error message is passed through", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ data: { myStatus: null }, errors: [{ message: 'Arkprts error.' }] }),
      }))
    );
    await expect(fetchAccountData(AUTH)).rejects.toThrow('Arkprts error.');
  });
});
