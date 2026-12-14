import type { ReactNode } from "react";

// Line icons for the contact means, shared by the Contact page and
// the footer. Same style as the header/bottom-nav icons: 24px grid,
// currentColor stroke, round caps and joins. Size comes from the
// parent (h-/w- classes on the svg via [&_svg]: selectors, or the
// default below).
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-[22px] w-[22px]"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const contactIcons: Record<string, ReactNode> = {
  Email: (
    <Icon>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 7 8.5 6 8.5-6" />
    </Icon>
  ),
  Phone: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"
      />
    </Icon>
  ),
  WhatsApp: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
      />
    </Icon>
  ),
  Address: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"
      />
      <circle cx="12" cy="10" r="3" />
    </Icon>
  ),
  "Opening hours": (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </Icon>
  ),
  Instagram: (
    <Icon>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
    </Icon>
  ),
  Facebook: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3V2Z"
      />
    </Icon>
  ),
  X: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4l16 16M20 4L4 20"
      />
    </Icon>
  ),
  LinkedIn: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z"
      />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </Icon>
  ),
  Telegram: (
    <Icon>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m22 2-7 20-4-9-9-4 20-7Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2 11 13" />
    </Icon>
  ),
};
