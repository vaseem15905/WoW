const PATHS = {
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5",
  clock: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2",
  camera: "M3.5 8h4l1.8-2.5h5.4L16.500 8h4v11h-17zM12 10.3a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z",
  video: "M3.500 7h11v10h-11zM14.500 10.500l6-3v9l-6-3z",
  trash: "M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 10.500v6M13.500 10.500v6",
  pencil: "M4 20l1-4.500L15.500 5a2.100 2.100 0 0 1 3 0l.500.500a2.100 2.100 0 0 1 0 3L8.500 19zM13.500 7l3.500 3.500",
  close: "M6 6l12 12M18 6L6 18",
  play: "M8 5.500v13l11-6.500z",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M12 4v16M4 12h16",
  leaf: "M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19c3-5 6-7.500 10-10",
};

type Props = { name: keyof typeof PATHS; size?: number; stroke?: number };

export default function Icon({ name, size = 20, stroke = 2.2 }: Props) {
  return (
    <svg
      className={`icon icon-${name}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
