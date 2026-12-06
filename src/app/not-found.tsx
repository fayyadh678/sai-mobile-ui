import Link from "next/link";
import { Inbox } from "lucide-react";

export default function NotFound() {
  return <main className="not-found">
    <Inbox size={48} strokeWidth={1.25} aria-hidden="true" />
    <p className="eyebrow">404</p>
    <h1>Nothing waiting here.</h1>
    <p>This page isn’t in your workspace.</p>
    <Link className="primary-button" href="/">Back to Home</Link>
  </main>;
}
