import { useEffect, useState } from "react";

export default function Motivation({ message, duration = 2000 }: { message: string; duration?: number }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), duration);
    return () => window.clearTimeout(timer);
  }, [duration]);
  return visible ? <p className="training-feedback" role="status">{message}</p> : null;
}
