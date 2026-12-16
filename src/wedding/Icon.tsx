const paths = {
  calendar: "M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5",
  book: "M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
  tune: "M3 7h6m4 0h8M3 17h10m4 0h4 M9 4v6m4 4v6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  chevron: "m8 10 4 4 4-4",
  people:
    "M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a6 6 0 0 1 12 0v2 M15 5a4 4 0 0 1 0 7m2 3a5 5 0 0 1 5 5",
  edit: "M14 5l5 5M4 20l4-1L21 6l-4-4L4 15z",
  close: "M6 6l12 12M6 18L18 6",
  check: "m5 12 4 4 10-10",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
};

export function Icon({
  name,
  size = 20,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
