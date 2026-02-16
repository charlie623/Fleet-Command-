/**
 * PDF generation for Dispatch Driver Information Sheets
 * Matches Python V16 layout with bilingual labels
 */

import jsPDF from 'jspdf';
import { DispatchRoute, Stop, LABELS, isHighlightPayment } from './types';
import { formatTime, calculateRouteTimes, roundTime15 } from './time-utils';

// Color constants
const RUSTY_GREEN: [number, number, number] = [41, 81, 53];
const WARNING_YELLOW: [number, number, number] = [255, 255, 0];
const LIGHT_GREY: [number, number, number] = [220, 220, 220];
const NAVY: [number, number, number] = [0, 0, 128];

interface GeneratePdfOptions {
  route: DispatchRoute;
  /** Optional creator email for PDF metadata */
  creator?: string;
}

/**
 * Generate a Driver Information Sheet PDF
 * Returns base64 string and filename
 */
export async function generateDispatchPdfBase64({
  route,
  creator,
}: GeneratePdfOptions): Promise<{ base64: string; filename: string }> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt', // Points for precise positioning (like Python)
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // ~612pt
  const pageHeight = doc.internal.pageSize.getHeight(); // ~792pt
  const margin = 20;

  // Set PDF properties
  const truckSafe = route.truck.replace(/\s+/g, '_').trim() || 'Unassigned';
  doc.setProperties({
    title: `Driver Sheet - Truck ${truckSafe}`,
    subject: `Delivery route for ${route.driver || 'Driver'}`,
    author: 'Rusty Oak Nursery',
    creator: creator || 'Rusty Oak Nursery',
  });

  // Filter valid stops
  const validStops = route.stops.filter(s => s.company || s.address);

  // Calculate times (including per-leg drive times from API)
  const driveMinutes = parseInt(route.driveTime, 10) || 0;
  const times = calculateRouteTimes(route.stops, driveMinutes, route.legDriveTimes || []);

  // Map stops with their calculated arrival times
  const stopsWithTime = validStops.map((stop, index) => ({
    ...stop,
    calculatedTime: times.stopTimes[index] || null,
  }));

  let pageNum = 1;

  // Helper to add logo (yPos is top of logo in jsPDF coordinates)
  const addLogo = async (yPos: number) => {
    try {
      const logoResponse = await fetch('/logo.png');
      const logoBlob = await logoResponse.blob();
      const logoBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(logoBlob);
      });

      // Get actual image dimensions to preserve aspect ratio
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.src = logoBase64;
      });

      // Scale to fit within header while preserving aspect ratio
      const maxWidth = 115;
      const maxHeight = 58;
      const aspectRatio = img.width / img.height;
      let width = maxWidth;
      let height = width / aspectRatio;

      // If height exceeds max, scale by height instead
      if (height > maxHeight) {
        height = maxHeight;
        width = height * aspectRatio;
      }

      doc.addImage(logoBase64, 'PNG', margin, yPos + 10, width, height);
    } catch (e) {
      console.warn('Could not add logo to PDF:', e);
    }
  };

  // Draw header (V16 compact style)
  // jsPDF uses top-left origin: y=0 is at TOP, increases downward
  const drawHeader = async (pageNumber: number) => {
    const headerTop = margin; // Start at top of page

    // Logo (top left) - positioned from top
    await addLogo(headerTop);

    // Company info (next to logo - tight spacing)
    const textX = margin + 110; // Clears logo (width ~115)
    doc.setFillColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('RUSTY OAK NURSERY, LTD', textX, headerTop + 25);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('1547 Marks Rd. Valley City, OH 44280', textX, headerTop + 38);
    doc.text('Office: (330) 225-7704 | Fax: (330) 273-3834', textX, headerTop + 50);

    // Driver info box (right side - compact V16 style)
    const boxX = 350;
    const boxY = headerTop + 5;
    const boxW = 240;
    const boxH = 100; // Increased to 100 to fit Date/Day and prevent overlap

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1.5);
    doc.rect(boxX, boxY, boxW, boxH);

    // Date and page
    // Use Delivery Date if available, otherwise Today
    const dateObj = route.deliveryDate ? new Date(route.deliveryDate + 'T12:00:00') : new Date();
    const dateStr = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    // "Dummy Proof" Date Display
    // Reduce font slightly to ensure long dates fit
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`${dateStr.toUpperCase()}`, boxX + 10, boxY + 16);

    // Generation Timestamp (small, below date)
    const genTime = new Date().toLocaleString('en-US', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(`Generated: ${genTime}`, boxX + 10, boxY + 26);
    doc.setTextColor(0);

    doc.setFontSize(8);
    doc.text(`Page ${pageNumber}`, boxX + boxW - 10, boxY + 15, { align: 'right' });

    // Driver
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('DRIVER:', boxX + 10, boxY + 42); // Shifted down
    doc.setFontSize(14);
    doc.text((route.driver || '').toUpperCase(), boxX + 60, boxY + 42);

    // Truck
    doc.setFontSize(10);
    doc.text('TRUCK:', boxX + 10, boxY + 60); // Shifted down

    const truckParts = route.truck ? route.truck.split(' - ') : ['Unassigned'];
    const truckId = truckParts[0] || 'Unassigned';
    const truckDesc = truckParts.length > 1 ? truckParts.slice(1).join(' - ') : '';

    doc.setFontSize(14);
    doc.text(truckId.toUpperCase(), boxX + 60, boxY + 60);
    if (truckDesc) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(truckDesc.substring(0, 35), boxX + 110, boxY + 60); // Truncate if needed
      doc.setFont('helvetica', 'bold');
    }

    // Trailer
    doc.setFontSize(10);
    doc.text('TRL:', boxX + 10, boxY + 80); // Shifted down

    const trailerParts = route.trailer ? route.trailer.split(' - ') : ['None'];
    const trailerId = trailerParts[0] || 'None';
    const trailerDesc = trailerParts.length > 1 ? trailerParts.slice(1).join(' - ') : '';

    doc.setFontSize(14);
    doc.text(trailerId.toUpperCase(), boxX + 60, boxY + 80);
    if (trailerDesc) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(trailerDesc.substring(0, 35), boxX + 110, boxY + 80); // Truncate if needed
      doc.setFont('helvetica', 'bold');
    }

    return boxY + boxH + 15; // Return Y position well below the box
  };

  // Draw time boxes (V16 horizontal style)
  // yPos is the top of the time boxes section
  const drawTimeBoxes = (yPos: number) => {
    if (!times.leaveTime) return yPos;

    const boxWidth = 180;
    const boxHeight = 18;

    // START TIME (Yellow) - Default 7:30 AM, or earlier if needed for delivery
    // Create 7:30 AM for today
    const defaultStart = new Date();
    defaultStart.setHours(7, 30, 0, 0);

    // Use the earlier of 7:30 AM or calculated start time
    const displayStartTime = times.startTime && times.startTime < defaultStart
      ? times.startTime
      : defaultStart;

    doc.setFillColor(...WARNING_YELLOW);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(margin, yPos, boxWidth, boxHeight, 'FD');
    doc.setFillColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`START: ${formatTime(displayStartTime)}`, margin + boxWidth / 2, yPos + 12, { align: 'center' });

    // LEAVE TIME (Red border)
    doc.setFillColor(255, 228, 225); // mistyrose
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(2);
    doc.rect(margin + 190, yPos, boxWidth, boxHeight, 'FD');
    doc.setTextColor(255, 0, 0);
    doc.text(`LEAVE: ${formatTime(times.leaveTime)}`, margin + 190 + boxWidth / 2, yPos + 12, { align: 'center' });
    doc.setTextColor(0, 0, 0);

    // RETURN TIME (Blue)
    if (times.returnTime) {
      const returnRounded = roundTime15(times.returnTime);
      doc.setFillColor(240, 248, 255); // aliceblue
      doc.setDrawColor(...NAVY);
      doc.setLineWidth(1);
      doc.rect(margin + 380, yPos, boxWidth, boxHeight, 'FD');
      doc.setTextColor(...NAVY);
      doc.text(`RETURN: ${formatTime(returnRounded)}`, margin + 380 + boxWidth / 2, yPos + 12, { align: 'center' });
      doc.setTextColor(0, 0, 0);
    }

    return yPos + boxHeight + 10;
  };

  // Draw a stop section (V16 compact style)
  const drawStop = (stop: typeof stopsWithTime[0], stopNum: number, yPos: number): number => {
    const boxHeight = 140;
    const boxWidth = pageWidth - 2 * margin;

    // Main box
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(margin, yPos, boxWidth, boxHeight);

    // Header bar (grey background)
    doc.setFillColor(...LIGHT_GREY);
    doc.rect(margin + 1, yPos + 1, boxWidth - 2, 20, 'F');

    // Stop number
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setFillColor(0, 0, 0);
    doc.text(`${LABELS.stop} ${stopNum}`, margin + 10, yPos + 14);

    // Arrival/Leave blanks in header
    doc.setFontSize(9);
    doc.text(LABELS.arrival.replace(': _______', ':'), 280, yPos + 14);
    doc.line(360, yPos + 14, 410, yPos + 14);
    doc.text(LABELS.leave.replace(': _______', ':'), 430, yPos + 14);
    doc.line(500, yPos + 14, 550, yPos + 14);

    // Row 1: Company and Time (start below header bar with padding)
    let rowY = yPos + 38;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(LABELS.company, margin + 10, rowY);
    doc.text(LABELS.time, 350, rowY);

    rowY += 14; // More space between label and value
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text((stop.company || '').slice(0, 45), margin + 10, rowY);

    // Time (navy blue, larger) - first stop shows calculated time, rest show ASAP
    const timeStr = stopNum === 1 && stop.calculatedTime
      ? formatTime(stop.calculatedTime)
      : 'ASAP';
    doc.setFontSize(14);
    doc.setTextColor(...NAVY);
    doc.text(timeStr, 350, rowY);
    doc.setTextColor(0, 0, 0);

    // Row 2: Address
    rowY += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(LABELS.address, margin + 10, rowY);

    rowY += 14; // More space between label and value
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(stop.address || '', margin + 10, rowY);

    // Row 3: Contact/Phone
    rowY += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Contact / Phone:', margin + 10, rowY);

    rowY += 12; // More space between label and value
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const contact = stop.contact || 'Site Contact';
    doc.text(`${contact}  --  ${stop.phone || ''}`, margin + 10, rowY);

    // Row 4: Payment (with highlighting)
    const payment = stop.payment || 'None';
    if (isHighlightPayment(payment)) {
      doc.setFillColor(...WARNING_YELLOW);
      doc.rect(348, rowY - 10, 150, 14, 'F');
      doc.setTextColor(255, 0, 0);
    }
    doc.setFontSize(10);
    doc.text(payment, 350, rowY);
    doc.setTextColor(0, 0, 0);

    // Notes/Instructions
    rowY += 14;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text((stop.notes || '').slice(0, 70), margin + 10, rowY);

    // Footer line
    doc.setDrawColor(150, 150, 150);
    doc.line(margin, yPos + boxHeight - 18, pageWidth - margin, yPos + boxHeight - 18);

    // Items accounted checkbox
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text(LABELS.itemsAccounted, margin + 10, yPos + boxHeight - 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('[  ] YES   [  ] NO', 320, yPos + boxHeight - 6);
    doc.text(LABELS.initial, 460, yPos + boxHeight - 6);

    return yPos + boxHeight + 8;
  };

  // Draw footer at bottom of page
  const drawFooter = () => {
    const footerTop = pageHeight - 55; // Position from bottom
    const footerWidth = pageWidth - 2 * margin;

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(margin, footerTop, footerWidth, 40);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(LABELS.footerWarn, pageWidth / 2, footerTop + 12, { align: 'center' });

    doc.setFont('helvetica', 'bolditalic');
    doc.text(LABELS.footerWarnEs, pageWidth / 2, footerTop + 24, { align: 'center' });

    doc.setFontSize(11);
    doc.text(LABELS.callForInstructions, pageWidth / 2, footerTop + 36, { align: 'center' });
  };

  // --- Generate PDF ---

  // Page 1 header
  let y = await drawHeader(pageNum);

  // Time boxes
  y = drawTimeBoxes(y);

  // Draw stops
  for (let i = 0; i < stopsWithTime.length; i++) {
    const stop = stopsWithTime[i];

    // Check if we need a new page (stop needs ~150pt, footer needs ~55pt)
    // y is current position from top, pageHeight - 55 is where footer starts
    if (y + 150 > pageHeight - 60) {
      drawFooter();
      doc.addPage();
      pageNum++;
      y = await drawHeader(pageNum);
    }

    y = drawStop(stop, i + 1, y);
  }

  // Final footer
  drawFooter();

  // Generate filename
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `Truck_${truckSafe}_${dateStr}.pdf`;

  // Get base64
  const pdfBase64 = doc.output('datauristring').split(',')[1];

  return { base64: pdfBase64, filename };
}

/**
 * Download PDF directly to browser
 */
export async function downloadDispatchPdf(options: GeneratePdfOptions) {
  const { base64, filename } = await generateDispatchPdfBase64(options);

  const link = document.createElement('a');
  link.href = `data:application/pdf;base64,${base64}`;
  link.download = filename;
  link.click();

  return filename;
}
