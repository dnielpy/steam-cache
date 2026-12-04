import type { Metadata } from "next";

import { QueueView } from "@/components/QueueView";

export const metadata: Metadata = { title: "Cola de descargas" };

export default function Queue() {
  return <QueueView />;
}
