import type { Metadata } from "next";
import { MobileApp } from "@/components/mobile-app";

export const metadata: Metadata = {
  title: "Explore",
  description: "Find your next tool in the SAI workspace.",
};

export default function ExplorePage() {
  return <MobileApp page="explore" />;
}
