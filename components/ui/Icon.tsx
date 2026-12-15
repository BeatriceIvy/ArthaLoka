import { cn } from "@/lib/cn";

/**
 * ArthaLoka icon set: drawn for this project on a 24px grid, 1.75 stroke,
 * round caps and joins, 2px corner radius. Decorative by default.
 * Add an icon by adding one path string (several sub-paths are fine).
 */
const CIRCLE = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z";

const PATHS = {
  home: "M3.5 10.2 12 3.5l8.5 6.7M5.5 8.6V19a1 1 0 0 0 1 1H10v-5.5h4V20h3.5a1 1 0 0 0 1-1V8.6",
  upload: "M12 15V4M7.5 8.5 12 4l4.5 4.5M4 14.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.5",
  table: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 9.5h18M3 14.5h18M9 9.5V20",
  columns: "M3 7h5M3 17h5M16 7h5M16 17h5M8 7c4 0 4 10 8 10M8 17c4 0 4-10 8-10",
  check: "m4.5 12.5 5 5 10-11",
  checkCircle: `${CIRCLE}m-3.5-8.8 2.5 2.5 4.6-5`,
  xCircle: `${CIRCLE}m-2.8-11.8 5.6 5.6m0-5.6-5.6 5.6`,
  chart: "M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M13 16V8M17.5 16v-6",
  box: "M12 3.2 20 7.5v9l-8 4.3-8-4.3v-9l8-4.3ZM4 7.5l8 4.3 8-4.3M12 11.8v9M8 5.4l8 4.3",
  trend: "m3 17.5 6-6 4 4 8-8M15.5 7.5H21V13",
  bulb: "M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2v.5h5V16c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z",
  menu: "M4 6.5h16M4 12h16M4 17.5h16",
  close: "M6 6l12 12M18 6 6 18",
  chevron: "m9.5 6 6 6-6 6",
  arrowRight: "M5 12h14M13.5 6.5 19 12l-5.5 5.5",
  arrowUp: "M12 19V5M6.5 10.5 12 5l5.5 5.5",
  arrowDown: "M12 5v14M17.5 13.5 12 19l-5.5-5.5",
  globe: `${CIRCLE}M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z`,
  alert: "M12 9.5v4M12 17h.01M10.3 4.2 2.8 17.5a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z",
  info: `${CIRCLE}M12 16.5v-5M12 8h.01`,
  lock: "M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M6 10.5h12a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1ZM12 14.5V17",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5M9 13h6M9 17h4",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M4 14.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.5",
  refresh: "M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9M18.5 3.5v3.8h-3.8M5.5 20.5v-3.8h3.8",
  database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  calendar: "M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM4 10h16M8.5 3v4M15.5 3v4",
  logout: "M14.5 4H18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5M9.5 7.5 5 12l4.5 4.5M5 12h10",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20.5a7 7 0 0 1 14 0",
  building: "M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M15 9h2a2 2 0 0 1 2 2v10M3 21h18M9 7.5h2M9 11.5h2M9 15.5h2",
  sparkle: "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9L12 3.5ZM18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
  monitor: "M4 4.5h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1ZM8.5 20.5h7M12 17v3.5",
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  className?: string;
  /** Flip horizontally in RTL (for chevrons/arrows that indicate direction). */
  directional?: boolean;
  /** Accessible label; omit for decorative icons. */
  label?: string;
}

export function Icon({ name, className, directional, label }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5 shrink-0", directional && "rtl:-scale-x-100", className)}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
