interface RaccordaMarkProps {
  className?: string;
}

export function RaccordaMark({ className }: RaccordaMarkProps) {
  return (
    <svg
      width={38}
      height={17}
      viewBox="0 0 44 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className ?? ""}`}
      aria-hidden="true"
    >
      <polygon points="0,0 23,0 14,20 0,20" fill="#D97736" />
      <polygon points="27,0 44,0 44,20 18,20" fill="currentColor" />
    </svg>
  );
}
