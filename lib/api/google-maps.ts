
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

export async function getTripDistance(origin: string, destination: string): Promise<{ distance: number, duration: string } | null> {
    if (!GOOGLE_MAPS_API_KEY) {
        console.warn("Google Maps API Key missing");
        return null;
    }

    try {
        const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&units=imperial&key=${GOOGLE_MAPS_API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.status !== "OK") {
            console.error("Maps API Error:", data.status);
            return null;
        }

        const element = data.rows[0].elements[0];
        if (element.status !== "OK") {
            return null; // Route not found
        }

        // Distance in meters, convert to miles
        const meters = element.distance.value;
        const miles = Math.round((meters * 0.000621371) * 10) / 10;

        return {
            distance: miles,
            duration: element.duration.text
        };

    } catch (e) {
        console.error("Failed to fetch distance", e);
        return null;
    }
}
