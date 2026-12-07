import { isCoverPhoto } from "../lib/appearance";
import { profileDisplayName } from "../lib/profile";
import type { WorkspaceProfile } from "../types";

export function ProfileAvatar({ profile }: { profile?: WorkspaceProfile }) {
  const words = profileDisplayName(profile).split(/\s+/u).filter(Boolean);
  const initials =
    words.length > 1
      ? words
          .slice(0, 2)
          .map((word) => Array.from(word)[0])
          .join("")
      : Array.from(words[0] ?? "MW")
          .slice(0, 2)
          .join("");

  return (
    <span className="profile-avatar" aria-hidden="true">
      {isCoverPhoto(profile?.avatar) ? (
        <img
          key={profile.avatar}
          src={profile.avatar}
          alt=""
          decoding="async"
        />
      ) : (
        <span>{initials.toLocaleUpperCase()}</span>
      )}
    </span>
  );
}
