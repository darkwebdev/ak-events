// Thin GraphQL client for ak-account-api — see config.js for the endpoint itself.
import { arkAccountApiUrl } from '../config.js';
import type { ArkAuth } from '../types.js';
import { AccountApiError } from './accountErrors.js';

const API_URL = arkAccountApiUrl;

interface GraphqlResponse<T> {
  data: T;
  errors?: { message?: string }[];
}

async function graphqlRequest<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
  } catch (err) {
    // No answer at all: offline, DNS, CORS, connection reset.
    throw new AccountApiError('network', (err as Error)?.message || String(err));
  }
  // The server answered, but not with GraphQL: Cloud Run's own 503 page while the
  // service is down, a 429 from the rate limiter, a 500 from a crash.
  let json: GraphqlResponse<T>;
  try {
    json = (await res.json()) as GraphqlResponse<T>;
  } catch {
    throw new AccountApiError(
      'http',
      `HTTP ${res.status ?? '?'}: not a GraphQL response`,
      res.status
    );
  }
  if (json.errors?.length) {
    throw new Error(json.errors[0]?.message || 'GraphQL request failed');
  }
  if (res.ok === false || !json.data) {
    throw new AccountApiError('http', `HTTP ${res.status ?? '?'}`, res.status);
  }
  return json.data;
}

interface SendAuthCodeResult {
  success: boolean;
  message?: string | null;
}

// Sends a one-time login code to `email` via Yostar (the same code the official
// game client would send). Returns { success, message }.
export async function sendAuthCode(email: string, server = 'en'): Promise<SendAuthCodeResult> {
  const data = await graphqlRequest<{ sendAuthCode: SendAuthCodeResult }>(
    `mutation SendAuthCode($email: String!, $server: String!) {
      sendAuthCode(email: $email, server: $server) {
        success
        message
      }
    }`,
    { email, server }
  );
  return data.sendAuthCode;
}

interface GetAuthTokenResult {
  success: boolean;
  channelUid?: string | null;
  yostarToken?: string | null;
  server?: string | null;
  error?: string | null;
}

// Exchanges the emailed one-time `code` for a Yostar session token. Returns
// { success, channelUid, yostarToken, server, error }. Note: this token is a real
// game session credential — using it (via fetchAccountData below) logs the player
// out of the game itself, per Yostar's single-session-per-account enforcement.
// (Tried reusing a stable device identity and, separately, resuming rather than
// re-running the login handshake — neither stopped the kick in testing against a
// real account: Yostar ties one live connection to the account itself, and any
// authenticated request, ours or the real game client's, claims that slot and
// evicts whoever held it. Not something fixable from this side.)
export async function getAuthToken(
  email: string,
  code: string,
  server = 'en'
): Promise<GetAuthTokenResult> {
  const data = await graphqlRequest<{ getAuthToken: GetAuthTokenResult }>(
    `mutation GetAuthToken($email: String!, $code: String!, $server: String!) {
      getAuthToken(email: $email, code: $code, server: $server) {
        success
        channelUid
        yostarToken
        server
        error
      }
    }`,
    { email, code, server }
  );
  return data.getAuthToken;
}

export interface FetchAccountDataResult {
  nickName: string | null;
  level: number | null;
  avatarUrl: string | null;
  orundum: number;
  originitePrime: number;
  headhuntingPermits: number;
  // Ten-roll Headhunting Permits — 10 pulls each.
  tenHeadhuntingPermits: number;
  // Every owned operator's potential rank (0 = Potential 1 … 5 = maxed), keyed by the
  // game's operator id — see OwnedOperators.
  roster: Record<string, number>;
  // Banner-specific progress — see BannerProgress.
  bannerProgress: BannerProgress;
  // Sanity right now and its cap.
  sanity: number | null;
  maxSanity: number | null;
  // Stages cleared with 3 stars — their one-time Originite Prime is claimed.
  threeStarStages: string[];
  // Unexpired sanity potions.
  sanityPotions: { itemId: string; sanity: number; count: number; expiresAt: number | null }[];
}

// What the account holds for particular banners: item counts by the game's item id
// (a Limited banner's Headhunting Data Contracts, LMTGS_COIN_<n>, and banner ten-roll
// permits), and per Limited banner (by the game's pool id) the pulls made there and
// whether its free 300-pull operator was claimed. Joined to banners through their
// gachaPoolId / contractItemId / tenRollItemId.
export interface BannerProgress {
  items: Record<string, number>;
  pools: Record<string, { pulls: number; freeCharClaimed: boolean }>;
}

interface FetchAccountDataResponse {
  myStatus?: {
    nickName?: string | null;
    level?: number | null;
    uid?: string | null;
    avatarUrl?: string | null;
    sanity?: number | null;
    maxSanity?: number | null;
  } | null;
  myInventory?: {
    orundum?: number | null;
    originitePrime?: number | null;
    headhuntingPermits?: number | null;
    tenHeadhuntingPermits?: number | null;
    bannerItems?: { itemId: string; count: number }[] | null;
    limitedPools?: { poolId: string; pulls: number; freeCharClaimed: boolean }[] | null;
    sanityPotions?:
      | { itemId: string; sanity: number; count: number; expiresAt?: number | null }[]
      | null;
  } | null;
  myRoster?: { charId?: string | null; potentialRank?: number | null }[] | null;
  myStages?: { stageId: string; state: number }[] | null;
}

const FETCH_ACCOUNT_QUERY = `query FetchAccountData($channelUid: String!, $yostarToken: String!, $server: String!) {
      myStatus(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        nickName
        level
        uid
        avatarUrl
        sanity
        maxSanity
      }
      myInventory(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        orundum
        originitePrime
        headhuntingPermits
        tenHeadhuntingPermits
        bannerItems {
          itemId
          count
        }
        limitedPools {
          poolId
          pulls
          freeCharClaimed
        }
        sanityPotions {
          itemId
          sanity
          count
          expiresAt
        }
      }
      myRoster(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        charId
        potentialRank
      }
      myStages(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        stageId
        state
      }
    }`;

// The same query without the fields an older ak-account deploy doesn't have.
function stripStageFields(query: string): string {
  return query
    .replace(/\n\s*sanity\n\s*maxSanity/, '')
    .replace(/\n\s*sanityPotions \{[^}]*\}/, '')
    .replace(/\n\s*myStages\([^)]*\) \{[^}]*\}/, '');
}

// dungeon.stages' state for "cleared with 3 stars".
const STAGE_STATE_COMPLETE = 3;

// Fetches the linked account's nickname/level/uid/avatar (for display, confirming
// which account is connected), current Orundum / Originite Prime / Headhunting
// Permit counts, operator roster, sanity and stage progress — all in one request, since every
// authenticated request logs the game session out, using a previously obtained { channelUid, yostarToken, server }.
// avatarUrl comes straight from myStatus as a ready-to-use image URL (resolved
// server-side from the account's own chosen portrait — this only works for the
// logged-in user's own avatar, not an arbitrary player id) and may be null if the
// portrait couldn't be resolved.
export async function fetchAccountData({
  channelUid,
  yostarToken,
  server,
}: ArkAuth): Promise<FetchAccountDataResult> {
  const vars = { channelUid, yostarToken, server };
  let data: FetchAccountDataResponse;
  try {
    data = await graphqlRequest<FetchAccountDataResponse>(FETCH_ACCOUNT_QUERY, vars);
  } catch (err) {
    // An ak-account deploy from before sanity/myStages rejects the whole query at
    // validation — before any Yostar call, so retrying costs no extra game logout.
    // (ak-account's GraphQL server quotes the field name with single quotes.)
    if (
      !/Cannot query field ['"](myStages|sanity|maxSanity|sanityPotions)['"]/.test(
        String((err as Error)?.message)
      )
    ) {
      throw err;
    }
    data = await graphqlRequest<FetchAccountDataResponse>(
      stripStageFields(FETCH_ACCOUNT_QUERY),
      vars
    );
  }
  return {
    nickName: data.myStatus?.nickName ?? null,
    level: data.myStatus?.level ?? null,
    avatarUrl: data.myStatus?.avatarUrl ?? null,
    sanity: data.myStatus?.sanity ?? null,
    maxSanity: data.myStatus?.maxSanity ?? null,
    sanityPotions: (data.myInventory?.sanityPotions ?? []).map((p) => ({
      itemId: p.itemId,
      sanity: p.sanity,
      count: p.count,
      expiresAt: p.expiresAt ?? null,
    })),
    threeStarStages: (data.myStages ?? [])
      .filter((s) => s.state >= STAGE_STATE_COMPLETE)
      .map((s) => s.stageId),
    orundum: data.myInventory?.orundum ?? 0,
    originitePrime: data.myInventory?.originitePrime ?? 0,
    headhuntingPermits: data.myInventory?.headhuntingPermits ?? 0,
    tenHeadhuntingPermits: data.myInventory?.tenHeadhuntingPermits ?? 0,
    bannerProgress: {
      items: Object.fromEntries(
        (data.myInventory?.bannerItems ?? []).map((i) => [i.itemId, i.count])
      ),
      pools: Object.fromEntries(
        (data.myInventory?.limitedPools ?? []).map((p) => [
          p.poolId,
          { pulls: p.pulls, freeCharClaimed: p.freeCharClaimed },
        ])
      ),
    },
    roster: Object.fromEntries(
      (data.myRoster ?? [])
        .filter((op) => op.charId)
        .map((op) => [op.charId as string, op.potentialRank ?? 0])
    ),
  };
}
