import { createFileRoute } from "@tanstack/react-router";
import { DeskApp } from "@/components/desk/App";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <DeskApp />;
}
