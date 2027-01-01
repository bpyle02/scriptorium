import { useEffect, useState } from "react";

const QUERY = "(min-width: 760px)";

export function useWideDesk(): boolean {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const apply = () => setWide(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return wide;
}
