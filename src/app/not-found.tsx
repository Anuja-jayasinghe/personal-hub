import type { Metadata } from "next";
import { LostScene } from "@/components/not-found/lost-scene";

export const metadata: Metadata = { title: "Not found" };

/** 404 (boards E7-flow, C327 to C332). It shows no data, so it needs no login. */
export default function NotFound() {
  return <LostScene />;
}
