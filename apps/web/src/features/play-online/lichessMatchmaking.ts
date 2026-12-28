import {
  acceptChallenge,
  cancelChallenge,
  createOpenChallenge,
  createSeek,
  createUserChallenge,
  declineChallenge,
  type ChallengeClockParams,
  type CreateSeekParams,
  type DeclineChallengeReason,
  type LichessChallenge,
} from './lichess';
import type {
  LichessControllerConfig,
  LichessGameState,
  OnlineGameStatus,
  OpenChallengeLink,
  RawLichessGameState,
} from './lichessGameTypes';

export interface LichessMatchmakingDeps {
  getConfig: () => LichessControllerConfig;
  getState: () => LichessGameState;
  isDisposed: () => boolean;
  emit: (patch: Partial<RawLichessGameState>) => void;
  requireToken: (override?: string) => string;
  resolveTokenOrEmit: (
    override?: string,
    fallbackStatus?: OnlineGameStatus,
  ) => string | null;
  notifyIfUnauthorized: (error: unknown) => void;
  startEventStream: (tokenOverride?: string) => Promise<void>;
  stopGameStreamInternal: () => void;
  fetchFn?: typeof fetch;
  inFlightActions: Set<string>;
}

export function createLichessMatchmaking(deps: LichessMatchmakingDeps) {
  let challengeGeneration = 0;
  let seekAbort: AbortController | null = null;
  let seekGraceTimer: ReturnType<typeof setTimeout> | null = null;
  let challengeAbort: AbortController | null = null;

  function clearSeekGraceTimer() {
    if (seekGraceTimer !== null) {
      clearTimeout(seekGraceTimer);
      seekGraceTimer = null;
    }
  }

  function stopSeekInternal() {
    clearSeekGraceTimer();
    if (seekAbort) {
      seekAbort.abort();
      seekAbort = null;
    }
  }

  function stopChallengeInternal() {
    challengeGeneration += 1;
    if (challengeAbort) {
      challengeAbort.abort();
      challengeAbort = null;
    }
  }

  async function startSeek(
    params: CreateSeekParams,
    tokenOverride?: string,
  ): Promise<void> {
    if (deps.isDisposed()) return;
    const token = deps.resolveTokenOrEmit(tokenOverride, 'idle');
    if (!token) return;
    stopSeekInternal();
    stopChallengeInternal();
    deps.stopGameStreamInternal();

    const controller = new AbortController();
    seekAbort = controller;
    deps.emit({
      status: 'seeking',
      gameId: null,
      outcome: null,
      savedGame: null,
      openChallenge: null,
      outgoingChallenge: null,
      error: null,
    });

    void deps.startEventStream(token);

    try {
      await createSeek(token, params, {
        signal: controller.signal,
        fetchFn: deps.fetchFn,
      });
      if (
        !deps.isDisposed() &&
        !controller.signal.aborted &&
        seekAbort === controller &&
        deps.getState().status === 'seeking'
      ) {
        clearSeekGraceTimer();
        seekGraceTimer = setTimeout(() => {
          seekGraceTimer = null;
          if (
            !deps.isDisposed() &&
            deps.getState().status === 'seeking' &&
            seekAbort === null
          ) {
            deps.emit({ status: 'idle' });
          }
        }, 3000);
      }
    } catch (error) {
      if (
        deps.isDisposed() ||
        controller.signal.aborted ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return;
      }
      deps.notifyIfUnauthorized(error);
      if (seekAbort === controller) seekAbort = null;
      deps.emit({
        status: 'idle',
        error: error instanceof Error ? error.message : 'Could not start seek.',
      });
    } finally {
      if (seekAbort === controller) seekAbort = null;
    }
  }

  function cancelSeek() {
    stopSeekInternal();
    if (deps.getState().status === 'seeking') {
      deps.emit({ status: 'idle', error: null });
    }
  }

  async function runChallengeCreate<T>(
    tokenOverride: string | undefined,
    fallbackError: string,
    request: (token: string, signal: AbortSignal) => Promise<T>,
  ): Promise<T | null> {
    if (deps.isDisposed()) return null;
    const token = deps.resolveTokenOrEmit(
      tokenOverride,
      deps.getState().status === 'challenging' ? 'idle' : undefined,
    );
    if (!token) return null;
    stopSeekInternal();
    stopChallengeInternal();
    const gen = challengeGeneration;
    const controller = new AbortController();
    challengeAbort = controller;
    void deps.startEventStream(token);
    deps.emit({ status: 'challenging', error: null });
    try {
      const result = await request(token, controller.signal);
      if (
        deps.isDisposed() ||
        controller.signal.aborted ||
        gen !== challengeGeneration
      ) {
        return null;
      }
      return result;
    } catch (error) {
      if (
        !deps.isDisposed() &&
        !controller.signal.aborted &&
        gen === challengeGeneration &&
        !(error instanceof Error && error.name === 'AbortError')
      ) {
        deps.notifyIfUnauthorized(error);
        const currentStatus = deps.getState().status;
        deps.emit({
          status: currentStatus === 'challenging' ? 'idle' : currentStatus,
          error: error instanceof Error ? error.message : fallbackError,
        });
      }
      return null;
    } finally {
      if (challengeAbort === controller) challengeAbort = null;
    }
  }

  async function createOpenChallengeLink(
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<OpenChallengeLink | null> {
    const response = await runChallengeCreate(
      tokenOverride,
      'Could not create challenge link.',
      (token, signal) =>
        createOpenChallenge(token, params, { signal, fetchFn: deps.fetchFn }),
    );
    if (!response) return null;
    const link: OpenChallengeLink = {
      id: response.challenge.id,
      url: response.challenge.url,
      urlWhite: response.urlWhite,
      urlBlack: response.urlBlack,
    };
    deps.emit({
      status: 'challenging',
      openChallenge: link,
      outgoingChallenge: response.challenge,
      error: null,
    });
    return link;
  }

  async function challengeUser(
    username: string,
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<LichessChallenge | null> {
    const response = await runChallengeCreate(
      tokenOverride,
      'Could not send challenge.',
      (token, signal) =>
        createUserChallenge(token, username, params, {
          signal,
          fetchFn: deps.fetchFn,
        }),
    );
    if (!response) return null;
    deps.emit({
      status: 'challenging',
      outgoingChallenge: response.challenge,
      openChallenge: null,
      error: null,
    });
    return response.challenge;
  }

  async function acceptIncomingChallenge(
    challengeId: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    const actionKey = `challenge:${challengeId}`;
    if (deps.isDisposed() || deps.inFlightActions.has(actionKey)) return false;
    deps.inFlightActions.add(actionKey);
    try {
      const token = deps.requireToken(tokenOverride);
      void deps.startEventStream(token);
      await acceptChallenge(token, challengeId, { fetchFn: deps.fetchFn });
      if (!deps.isDisposed()) {
        deps.emit({
          incomingChallenges: deps
            .getState()
            .incomingChallenges.filter((c) => c.id !== challengeId),
          error: null,
        });
      }
      return true;
    } catch (error) {
      deps.notifyIfUnauthorized(error);
      if (!deps.isDisposed()) {
        deps.emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not accept challenge.',
        });
      }
      return false;
    } finally {
      deps.inFlightActions.delete(actionKey);
    }
  }

  async function declineIncomingChallenge(
    challengeId: string,
    reason: DeclineChallengeReason = 'generic',
    tokenOverride?: string,
  ): Promise<boolean> {
    const actionKey = `challenge:${challengeId}`;
    if (deps.isDisposed() || deps.inFlightActions.has(actionKey)) return false;
    deps.inFlightActions.add(actionKey);
    try {
      const token = deps.requireToken(tokenOverride);
      await declineChallenge(token, challengeId, reason, {
        fetchFn: deps.fetchFn,
      });
      if (!deps.isDisposed()) {
        deps.emit({
          incomingChallenges: deps
            .getState()
            .incomingChallenges.filter((c) => c.id !== challengeId),
        });
      }
      return true;
    } catch (error) {
      deps.notifyIfUnauthorized(error);
      if (!deps.isDisposed()) {
        deps.emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not decline challenge.',
        });
      }
      return false;
    } finally {
      deps.inFlightActions.delete(actionKey);
    }
  }

  async function cancelOutgoingChallenge(
    challengeId?: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    const state = deps.getState();
    const id =
      challengeId ?? state.outgoingChallenge?.id ?? state.openChallenge?.id;
    const wasChallenging = state.status === 'challenging';
    stopChallengeInternal();
    if (deps.isDisposed()) return false;
    const gen = challengeGeneration;
    if (wasChallenging || state.openChallenge || state.outgoingChallenge) {
      deps.emit({
        status: wasChallenging ? 'idle' : state.status,
        openChallenge: null,
        outgoingChallenge: null,
        error: null,
      });
    }
    if (!id) {
      return wasChallenging;
    }
    const token = tokenOverride ?? deps.getConfig().token;
    if (!token) {
      return false;
    }
    const actionKey = `cancel-challenge:${id}`;
    if (deps.inFlightActions.has(actionKey)) return true;
    deps.inFlightActions.add(actionKey);
    try {
      await cancelChallenge(token, id, { fetchFn: deps.fetchFn });
      return true;
    } catch (error) {
      deps.notifyIfUnauthorized(error);
      if (
        !deps.isDisposed() &&
        gen === challengeGeneration &&
        deps.getState().status === 'idle'
      ) {
        deps.emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not cancel challenge.',
        });
      }
      return false;
    } finally {
      deps.inFlightActions.delete(actionKey);
    }
  }

  return {
    stopSeekInternal,
    stopChallengeInternal,
    startSeek,
    cancelSeek,
    createOpenChallengeLink,
    challengeUser,
    acceptIncomingChallenge,
    declineIncomingChallenge,
    cancelOutgoingChallenge,
  };
}
