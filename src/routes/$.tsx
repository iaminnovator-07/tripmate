import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@/components/ClientOnly";
import TripMateApp from "@/TripMateApp";
import { FullPageLoader } from "@/components/Loader";

// Catch-all: react-router-dom owns all sub-paths.
export const Route = createFileRoute("/$")({
  component: Catchall,
});

function Catchall() {
  return (
    <ClientOnly fallback={<FullPageLoader />}>
      <TripMateApp />
    </ClientOnly>
  );
}
