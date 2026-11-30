/**
 * VoiceCommandContext — global voice command event bus + live app context.
 *
 * The VoiceOrb dispatches structured actions here and reads live UI state
 * (which section/tab/sub-tab is open and what claims are currently displayed)
 * so the AI can route accurately and answer follow-up questions.
 */

import { createContext, useContext, useRef, useCallback, ReactNode } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

export type VoiceAction =
  | 'verify_youtube'
  | 'verify_video'
  | 'verify_text'
  | 'verify_image'
  | 'open_belief_engine'
  | 'open_evidence'
  | 'open_family_bridge'
  | 'open_monitor'
  | 'navigate_home'
  | 'clear_link'
  | 'clear_video'
  | 'clear_image'
  | 'clear_text'
  | 'clear_all'
  | 'unknown';

export interface VoiceCommand {
  action: VoiceAction;
  /** URL for youtube, text for text/belief, etc. */
  payload?: string;
  /** 'clipboard' | 'spoken' — where to get the content from */
  source?: 'clipboard' | 'spoken';
  /** Original spoken language detected */
  lang?: 'en' | 'hi';
}

export interface VisibleClaimSummary {
  text: string;
  verdict: string;
  rationale: string;
  caveat: string;
  nextStep: string;
}

export interface VoiceAppContext {
  viewMode: 'landing' | 'workspace';
  activeTab: string;
  claimLabMode: 'text' | 'image' | 'video' | 'youtube';
  currentAnalysis: {
    overallSummary: string;
    claims: VisibleClaimSummary[];
  } | null;
}

/** Handler registered by a component. Returns a spoken result string or null. */
type CommandHandler = (cmd: VoiceCommand) => Promise<string | null>;

/** Navigate callback registered by App.tsx */
type NavigateHandler = (tab: string) => void;

interface VoiceCommandContextValue {
  /**
   * Register a handler for one or more actions.
   * Returns an unregister function — call in useEffect cleanup.
   */
  registerHandler: (actions: VoiceAction[], handler: CommandHandler) => () => void;
  /** Register the app-level navigation callback */
  registerNavigate: (handler: NavigateHandler) => () => void;
  /** Dispatch a command — resolves with spoken result text */
  dispatch: (cmd: VoiceCommand) => Promise<string>;
  /** Navigate to a workspace tab (called internally by dispatch) */
  navigate: (tab: string) => void;
  /** Update live app/tab/claims context for follow-ups & tab awareness */
  setAppContext: (partial: Partial<VoiceAppContext>) => void;
  /** Read current live app/tab/claims context */
  getAppContext: () => VoiceAppContext;
}

// ── Context ───────────────────────────────────────────────────────────────────

const VoiceCommandContext = createContext<VoiceCommandContextValue | null>(null);

export function VoiceCommandProvider({ children }: { children: ReactNode }) {
  // Map from action → array of handlers (last-registered wins)
  const handlersRef = useRef<Map<VoiceAction, CommandHandler[]>>(new Map());
  const navigateRef = useRef<NavigateHandler | null>(null);
  const appContextRef = useRef<VoiceAppContext>({
    viewMode: 'landing',
    activeTab: 'claim-lab',
    claimLabMode: 'text',
    currentAnalysis: null,
  });

  const setAppContext = useCallback((partial: Partial<VoiceAppContext>) => {
    appContextRef.current = { ...appContextRef.current, ...partial };
  }, []);

  const getAppContext = useCallback((): VoiceAppContext => {
    return appContextRef.current;
  }, []);

  const registerHandler = useCallback(
    (actions: VoiceAction[], handler: CommandHandler) => {
      actions.forEach((action) => {
        const existing = handlersRef.current.get(action) ?? [];
        handlersRef.current.set(action, [...existing, handler]);
      });
      return () => {
        actions.forEach((action) => {
          const existing = handlersRef.current.get(action) ?? [];
          handlersRef.current.set(
            action,
            existing.filter((h) => h !== handler)
          );
        });
      };
    },
    []
  );

  const registerNavigate = useCallback((handler: NavigateHandler) => {
    navigateRef.current = handler;
    return () => {
      navigateRef.current = null;
    };
  }, []);

  const navigate = useCallback((tab: string) => {
    navigateRef.current?.(tab);
  }, []);

  const dispatch = useCallback(async (cmd: VoiceCommand): Promise<string> => {
    const { action } = cmd;

    // Navigation side-effects first
    switch (action) {
      case 'verify_youtube':
      case 'verify_video':
      case 'verify_text':
      case 'verify_image':
      case 'clear_link':
      case 'clear_video':
      case 'clear_image':
      case 'clear_text':
      case 'clear_all':
        navigateRef.current?.('claim-lab');
        break;
      case 'open_belief_engine':
        navigateRef.current?.('belief-engine');
        break;
      case 'open_evidence':
        navigateRef.current?.('stories');
        break;
      case 'open_family_bridge':
        navigateRef.current?.('family-bridge');
        break;
      case 'open_monitor':
        navigateRef.current?.('monitor');
        break;
      case 'navigate_home':
        navigateRef.current?.('home');
        break;
    }

    // Wait for target tab/component to mount and register its handler (up to 1s)
    let handlers = handlersRef.current.get(action) ?? [];
    for (let i = 0; i < 20 && handlers.length === 0; i++) {
      await new Promise((r) => setTimeout(r, 50));
      handlers = handlersRef.current.get(action) ?? [];
    }

    if (handlers.length === 0) {
      return cmd.lang === 'hi'
        ? 'मैंने सेक्शन खोल दिया है, आप यहाँ से आगे बढ़ सकते हैं।'
        : 'I have opened that section for you.';
    }

    // Use the last-registered handler
    const handler = handlers[handlers.length - 1];
    try {
      const result = await handler(cmd);
      return result ?? 'Done.';
    } catch (err) {
      console.error('[VoiceCommand] handler error:', err);
      return 'Something went wrong while processing your request. Please try again.';
    }
  }, []);

  return (
    <VoiceCommandContext.Provider
      value={{
        registerHandler,
        registerNavigate,
        dispatch,
        navigate,
        setAppContext,
        getAppContext,
      }}
    >
      {children}
    </VoiceCommandContext.Provider>
  );
}

export function useVoiceCommand() {
  const ctx = useContext(VoiceCommandContext);
  if (!ctx) throw new Error('useVoiceCommand must be used inside VoiceCommandProvider');
  return ctx;
}
