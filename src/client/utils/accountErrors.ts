// Turns whatever went wrong while talking to ak-account-api (and, through it, Yostar
// and the game servers) into a message a player can understand and act on: what
// happened, what to do about it, and which button does that. The raw error is kept
// as `detail` for the "Details" disclosure and the console, never as the headline.

// Which request failed: decides what a failure most likely means and what the fix is.
export type AccountStep = 'sendCode' | 'verifyCode' | 'fetch';

// What the error box's button does: try the same request again, drop the saved login
// and start over with a new email code, send a new code to the same email, or reload
// the page for a newer build.
export type AccountErrorAction = 'retry' | 'reconnect' | 'resend' | 'reload';

export interface AccountErrorInfo {
  title: string;
  hint: string;
  action: AccountErrorAction | null;
  // The underlying error, for the "Details" disclosure.
  detail: string;
}

// Thrown by the GraphQL client for failures below GraphQL itself, so they can be told
// apart from the API's own error messages.
export class AccountApiError extends Error {
  readonly kind: 'network' | 'http';

  readonly status?: number;

  constructor(kind: 'network' | 'http', message: string, status?: number) {
    super(message);
    this.name = 'AccountApiError';
    this.kind = kind;
    this.status = status;
  }
}

// Yostar's own failure body, which ak-account passes through as a JSON string in
// sendAuthCode.message / getAuthToken.error: {"Code": 100303, "Msg": "…"}. Msg is
// usually in Chinese, so only the code is useful for picking a message.
interface YostarFailure {
  code: number | null;
  msg: string | null;
}

function parseYostarFailure(raw: string): YostarFailure | null {
  try {
    const parsed = JSON.parse(raw) as { Code?: unknown; Msg?: unknown };
    if (parsed && typeof parsed === 'object' && 'Code' in parsed) {
      return {
        code: typeof parsed.Code === 'number' ? parsed.Code : Number(parsed.Code) || null,
        msg: typeof parsed.Msg === 'string' ? parsed.Msg : null,
      };
    }
  } catch {
    // Not JSON: a plain message from ak-account itself.
  }
  return null;
}

// Yostar: request parameters rejected — for sendAuthCode, an invalid email address.
const YOSTAR_BAD_REQUEST = 100400;

const RATE_LIMITED = /rate.?limit|too many|429/i;

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function networkError(detail: string): AccountErrorInfo {
  if (isOffline()) {
    return {
      title: "You're offline.",
      hint: 'Reconnect to the internet, then try again.',
      action: 'retry',
      detail,
    };
  }
  return {
    title: "Can't reach the account server.",
    hint: 'Check your internet connection and try again. If it still fails, the server may be down for a while.',
    action: 'retry',
    detail,
  };
}

function httpError(status: number | undefined, detail: string): AccountErrorInfo {
  if (status === 429) {
    return {
      title: 'Too many requests.',
      hint: 'Wait a minute, then try again.',
      action: 'retry',
      detail,
    };
  }
  return {
    title: `The account server isn't responding${status ? ` (error ${status})` : ''}.`,
    hint: 'It may be starting up or temporarily down. Wait a minute and try again.',
    action: 'retry',
    detail,
  };
}

// A failure the API reported for the step, as a message (GraphQL error) or as
// Yostar's own failure body (an unsuccessful sendAuthCode / getAuthToken).
function stepError(step: AccountStep, detail: string): AccountErrorInfo {
  if (RATE_LIMITED.test(detail)) return httpError(429, detail);

  // ak-events asked for a field this ak-account deploy doesn't have (or the other way
  // round): the page is out of step with the server.
  if (/Cannot query field|Unknown argument|must have a selection/i.test(detail)) {
    return {
      title: 'This page is out of date.',
      hint: 'Reload the page to get the latest version of ak-events.',
      action: 'reload',
      detail,
    };
  }

  const yostar = parseYostarFailure(detail);

  if (step === 'sendCode') {
    if (yostar?.code === YOSTAR_BAD_REQUEST || /email/i.test(yostar?.msg ?? '')) {
      return {
        title: "That email address wasn't accepted.",
        hint: 'Check it for typos. Use the email your Yostar account is registered with.',
        action: null,
        detail,
      };
    }
    return {
      title: "Yostar didn't send the code.",
      hint: 'Check the email address and try again in a minute.',
      action: 'retry',
      detail,
    };
  }

  if (step === 'verifyCode') {
    return {
      title: "That code didn't work.",
      hint: 'Codes expire after a few minutes, and only the newest one works. Check your latest email, or send a new code.',
      action: 'resend',
      detail,
    };
  }

  // step === 'fetch': the game or Yostar turned the saved login down. ak-account
  // reports every such rejection as a bare "Arkprts error." (the base message of the
  // library it uses, without the game's own reason), so the cause can't be told from
  // here. Logging in again with a new code is the one step that fixes it on our side.
  if (
    /arkprts|verify fail|token|auth|login|session|expired|unauthori[sz]ed|forbidden/i.test(detail)
  ) {
    return {
      title: "The game didn't accept your saved login.",
      hint: 'Log in again with a new email code. If that fails too, the game servers may be having trouble: try again later.',
      action: 'reconnect',
      detail,
    };
  }

  return {
    title: "Couldn't load your account data.",
    hint: 'Try again. If it keeps failing, log out and connect your account again.',
    action: 'retry',
    detail,
  };
}

// For an exception thrown while running `step`.
export function describeAccountError(err: unknown, step: AccountStep): AccountErrorInfo {
  const detail = (err as Error)?.message || String(err);
  if (err instanceof AccountApiError) {
    return err.kind === 'network' ? networkError(detail) : httpError(err.status, detail);
  }
  // fetch() itself rejects with a TypeError when the request never got an answer
  // (offline, DNS, CORS, connection reset) — "Failed to fetch" / "Load failed" /
  // "NetworkError when attempting to fetch resource".
  if (err instanceof TypeError && /fetch|network|load failed/i.test(detail)) {
    return networkError(detail);
  }
  return stepError(step, detail);
}

// For an answer that came back unsuccessful (success: false), with the API's message.
export function describeAccountFailure(
  message: string | null | undefined,
  step: AccountStep
): AccountErrorInfo {
  return stepError(step, message || 'No details from the server.');
}
