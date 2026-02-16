import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Vehicle, VehicleStatus } from "@/types/vehicle";
import { format } from "date-fns";
import { getDisplayUnitId } from "./fleet-logic";

export async function generateFleetReport(data: VehicleStatus[], title: string = "Fleet Report") {
    const doc = new jsPDF();

    // Branding
    // Try to add logo if available (requires async in real app usually, but we'll try direct addImage if valid URL)
    // For now, we use a nice text header
    // Branding - Logo
    try {
        const logoUrl = "/Logo.png";
        const logoImg = await loadImage(logoUrl);

        // Calculate Aspect Ratio to prevent squishing
        const imgProps = doc.getImageProperties(logoImg);
        const width = 25;
        const height = (imgProps.height * width) / imgProps.width;

        // Add Logo
        // Adjusted Y to 13 to match top of "Rusty Oak Nursery" text (approx baseline 20 - height)
        doc.addImage(logoImg, "PNG", 14, 13, width, height);

        // Title (Offset by logo width)
        doc.setTextColor(22, 163, 74); // Green
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("Rusty Oak Nursery", 45, 20); // Baseline at 20

        // Sub-Title
        doc.setTextColor(60);
        doc.setFontSize(14);
        doc.setFont("helvetica", "normal");
        doc.text(title, 45, 28); // x moved to 45

        // Date
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${format(new Date(), "MMM d, yyyy h:mm a")}`, 45, 34); // x moved to 45

    } catch (e) {
        console.error("Could not load logo", e);
        // Fallback if logo fails
        doc.setTextColor(22, 163, 74);
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("Rusty Oak Nursery", 14, 20);

        doc.setTextColor(60);
        doc.setFontSize(14);
        doc.setFont("helvetica", "normal");
        doc.text(title, 14, 28);
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${format(new Date(), "MMM d, yyyy h:mm a")}`, 14, 34);
    }

    // Table Data
    const tableData = data.map((status) => {
        const { vehicle } = status;
        const reading = vehicle.type === 'Skid Loader'
            ? `${vehicle.currentHours.toLocaleString()} hrs`
            : `${vehicle.currentMiles.toLocaleString()} mi`;

        let serviceText = "OK";
        if (status.isOverdue) serviceText = "OVERDUE";
        else if (status.isDueSoon) serviceText = "Due Soon";
        else if (status.needsService) serviceText = "Service Due";

        return [
            getDisplayUnitId(vehicle),
            vehicle.description,
            vehicle.type,
            vehicle.plate || "-",
            serviceText,
            getStatusDetail(status),
            reading
        ];
    });

    // Generate Table
    autoTable(doc, {
        head: [["Unit ID", "Description", "Type", "Plate", "Status", "Next Service", "Reading"]],
        body: tableData,
        startY: 45, // Pushed down to clear logo
        styles: { fontSize: 8 },
        headStyles: { fillColor: [22, 163, 74] }, // Green header
        alternateRowStyles: { fillColor: [240, 253, 244] },
    });

    // Save / Preview
    // doc.save(`Fleet_Report_${format(new Date(), "yyyy-MM-dd")}.pdf`);
    window.open(URL.createObjectURL(doc.output("blob")), "_blank");
}

export async function generateTowingPDF(vehicles: Vehicle[], getCompatibleList: (id: string, v: Vehicle) => string[]) {
    const doc = new jsPDF();

    // Branding - Logo
    try {
        const logoUrl = "/Logo.png";
        const logoImg = await loadImage(logoUrl);
        const imgProps = doc.getImageProperties(logoImg);
        const width = 25;
        const height = (imgProps.height * width) / imgProps.width;
        doc.addImage(logoImg, "PNG", 14, 13, width, height);

        doc.setTextColor(22, 163, 74); // Green
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("Rusty Oak Nursery", 45, 20);

        doc.setTextColor(60);
        doc.setFontSize(14);
        doc.setFont("helvetica", "normal");
        doc.text("Towing Compatibility Guide", 45, 28);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${format(new Date(), "MMM d, yyyy")}`, 45, 34);

    } catch (e) {
        // Fallback without logo
        doc.setTextColor(22, 163, 74);
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("Rusty Oak Nursery", 14, 20);
        doc.text("Towing Compatibility Guide", 14, 28);
    }

    // Filter Trucks
    const trucks = vehicles.filter(v => v.type === 'Truck' || (v.towingCapacity && v.towingCapacity > 0));

    const tableData = trucks.map(truck => {
        const allowedIds = getCompatibleList(truck.unitId, truck);
        const compatibleText = allowedIds.length > 0 ? allowedIds.join(", ") : "No compatible items listed";

        return [
            getDisplayUnitId(truck),
            truck.description,
            compatibleText
        ];
    });

    autoTable(doc, {
        head: [["Truck ID", "Description", "Compatible Trailers / Equipment"]],
        body: tableData,
        startY: 45,
        styles: { fontSize: 10, cellPadding: 3 },
        headStyles: { fillColor: [22, 163, 74] },
        columnStyles: {
            0: { cellWidth: 25, fontStyle: 'bold' },
            1: { cellWidth: 60 },
            2: { cellWidth: 'auto' }
        },
        alternateRowStyles: { fillColor: [240, 253, 244] },
    });

    window.open(URL.createObjectURL(doc.output("blob")), "_blank");
}

function getStatusDetail(status: VehicleStatus): string {
    if (status.isOverdue) return `OVERDUE: ${status.serviceDetail}`;
    if (status.needsService) return `DUE: ${status.serviceDetail}`;

    // Show interval if OK
    return status.serviceInterval || "OK";
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = url;
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
    });
}
