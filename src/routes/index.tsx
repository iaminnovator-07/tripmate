import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@/components/ClientOnly";
import TripMateApp from "@/TripMateApp";
import { FullPageLoader } from "@/components/Loader";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <ClientOnly fallback={<FullPageLoader />}>
      <TripMateApp />
    </ClientOnly>
  );
}
