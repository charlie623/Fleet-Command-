import { getVehicles } from "@/lib/actions";
import TowingClient from "./towing-client";

// Server Component (Default in App Router)
export default async function Page() {
    // 1. Fetch Data on Server
    const vehicles = await getVehicles();

    // 2. Pass to Client Component
    return <TowingClient vehicles={vehicles} />;
}
