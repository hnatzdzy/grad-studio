const paths = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="16" height="15" rx="2" />
      <path d="M7 2v6M15 2v6M3 10h16" />
      <circle cx="17" cy="17" r="5" />
      <path d="M17 14v3l2 1" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="5" width="17" height="15" rx="2" />
      <path d="M3 7V4h14M20 11h-6v5h6M17 13.5h.1" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  chat: <path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5" />,
  hourglass: (
    <>
      <path d="M5 3h14M5 21h14M7 3v3c0 3 5 4 5 6s-5 3-5 6v3M17 3v3c0 3-5 4-5 6s5 3 5 6v3" />
    </>
  ),
};
export default function UiIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
