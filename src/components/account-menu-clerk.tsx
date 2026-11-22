"use client";

import { UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { AccountIcon } from "@/components/account-icon";
import { clerkAppearance } from "@/lib/clerk-appearance";

function BagIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="size-4"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 8h12l-1 12H7L6 8Zm3-3a3 3 0 0 1 6 0v3H9V5Z"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="size-4"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 3v3m8-3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
      />
    </svg>
  );
}

function SignInLink({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/sign-in"
      className={`inline-flex h-[2.65rem] items-center gap-2 px-2.5 text-[11px] font-medium uppercase tracking-[0.18em] transition hover:opacity-60 sm:h-[2.75rem] ${
        inverse ? "text-white" : "text-black"
      }`}
      aria-label="Sign in"
    >
      <AccountIcon className="size-[1.2rem] shrink-0" />
      <span className="hidden sm:inline">Sign in</span>
    </Link>
  );
}

function AccountIconFallback({ inverse = false }: { inverse?: boolean }) {
  return (
    <span
      className={`nav-icon inline-flex ${inverse ? "text-white" : "text-black"}`}
      aria-hidden
    >
      <AccountIcon />
    </span>
  );
}

const userButtonAppearance = {
  ...clerkAppearance,
  elements: {
    ...clerkAppearance.elements,
    avatarBox: "size-[1.35rem] rounded-full ring-1 ring-white/25",
    userButtonTrigger:
      "rounded-full focus:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
  },
} as const;

/** Clerk-standard account control: UserButton when signed in, always-visible Sign in link when out or loading. */
export function AccountMenuClerk({ inverse = false }: { inverse?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded || !isSignedIn) {
    return <SignInLink inverse={inverse} />;
  }

  return (
    <div className="nav-icon inline-flex">
      <UserButton
        fallback={<AccountIconFallback inverse={inverse} />}
        appearance={userButtonAppearance}
        userProfileProps={{
          appearance: clerkAppearance,
        }}
      >
        <UserButton.MenuItems>
          <UserButton.Link
            label="My orders"
            labelIcon={<BagIcon />}
            href="/account/orders"
          />
          <UserButton.Link
            label="My bookings"
            labelIcon={<CalendarIcon />}
            href="/account/bookings"
          />
          <UserButton.Action label="manageAccount" />
          <UserButton.Action label="signOut" />
        </UserButton.MenuItems>
      </UserButton>
    </div>
  );
}
