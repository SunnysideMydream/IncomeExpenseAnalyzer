import type { WorkspaceProfile } from "../types";

export const USERNAME_MAX_LENGTH = 36;
const disallowedNameCharacters = /[@\p{Cc}\p{Zl}\p{Zp}]/u;

export function isProfileUsername(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= USERNAME_MAX_LENGTH &&
    value === value.trim() &&
    !disallowedNameCharacters.test(value)
  );
}

export function profileDisplayName(profile?: WorkspaceProfile): string {
  if (isProfileUsername(profile?.username)) return profile.username;
  const legacyName =
    typeof profile?.name === "string" ? profile.name.trim() : "";
  return disallowedNameCharacters.test(legacyName) ? "" : legacyName;
}
