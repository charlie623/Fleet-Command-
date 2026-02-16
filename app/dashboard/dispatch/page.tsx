
import { getVehicles } from "@/lib/actions";
import DispatchClient from "./dispatch-client";

export default async function Page() {
    console.log("Dispatch Page: Starting...");
    try {
        const vehicles = await getVehicles();
        console.log(`Dispatch Page: Loaded ${vehicles.length} vehicles.`);
        return <DispatchClient vehicles={vehicles} />;
    } catch (error) {
        console.error("Dispatch Page: Error loading vehicles:", error);
        throw error;
    }
}
