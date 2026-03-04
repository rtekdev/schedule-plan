export type LandingEntryMode = "guide" | "login";

export type OnboardingLaunchPayload = {
  mode: LandingEntryMode;
  nextPath?: string;
  pendingToken?: string;
  oauthProvider?: "google";
};

export const ONBOARDING_OPEN_EVENT = "saldia:onboarding-open";

export function sanitizePanelNextPath(path: string | null | undefined) {
  if (!path) {
    return undefined;
  }

  return path.startsWith("/panel") ? path : undefined;
}

export function openOnboarding(
  mode: LandingEntryMode,
  nextPath?: string,
  extras?: Pick<OnboardingLaunchPayload, "pendingToken" | "oauthProvider">
) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<OnboardingLaunchPayload>(ONBOARDING_OPEN_EVENT, {
      detail: {
        mode,
        nextPath: sanitizePanelNextPath(nextPath),
        pendingToken: extras?.pendingToken,
        oauthProvider: extras?.oauthProvider
      }
    })
  );
}
