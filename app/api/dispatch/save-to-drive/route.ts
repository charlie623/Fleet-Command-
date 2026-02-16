import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { Readable } from 'stream';
import { googleSheetsRepo } from '@/lib/api/vehicle-repo-sheets';

const DISPATCH_DRIVE_ID = process.env.GOOGLE_DRIVE_DISPATCH_FOLDER_ID;

interface SaveDispatchRequest {
  pdfBase64: string;
  jsonData: string; // JSON string of route data
  driver: string;   // Driver name (required, used for filename)
  date: string;     // ISO date string YYYY-MM-DD
  truckId?: string;
  trailerId?: string;
  distance?: string;
}

interface FileMetadata {
  uploadedByEmail: string;
  uploadedAt: string;
}

// Initialize Google Drive API with service account
const driveAuth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  },
  scopes: ['https://www.googleapis.com/auth/drive'],
});

const drive = google.drive({ version: 'v3', auth: driveAuth });

async function findOrCreateFolder(
  name: string,
  parentId: string
): Promise<string> {
  // Search for existing folder
  const searchResponse = await drive.files.list({
    q: `name='${name}' and mimeType='application/vnd.google-apps.folder' and '${parentId}' in parents and trashed=false`,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
    corpora: 'drive',
    driveId: DISPATCH_DRIVE_ID,
    fields: 'files(id, name)',
  });

  const existing = searchResponse.data.files?.[0];
  if (existing?.id) {
    return existing.id;
  }

  // Create new folder
  const createResponse = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    },
    supportsAllDrives: true,
    fields: 'id',
  });

  if (!createResponse.data.id) {
    throw new Error(`Failed to create folder: ${name}`);
  }

  return createResponse.data.id;
}

export async function POST(request: NextRequest) {
  try {
    if (!DISPATCH_DRIVE_ID) {
      return NextResponse.json(
        { success: false, error: 'Google Drive Dispatch folder not configured. Set GOOGLE_DRIVE_DISPATCH_FOLDER_ID env var.' },
        { status: 500 }
      );
    }

    // Get current user session
    // Get current user session
    const userEmail = 'fleet-manager@system';

    const body: SaveDispatchRequest = await request.json();
    const { pdfBase64, jsonData, driver, date, truckId, trailerId, distance } = body;

    if (!pdfBase64 || !jsonData || !driver || !date) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields (driver name is required)' },
        { status: 400 }
      );
    }

    // Create metadata
    const fileMetadata: FileMetadata = {
      uploadedByEmail: userEmail,
      uploadedAt: new Date().toISOString(),
    };
    const description = JSON.stringify(fileMetadata);

    // Parse date to create nested folder structure: Year/Month/Day
    const parsedDate = new Date(date + 'T12:00:00'); // Add time to avoid timezone issues
    const year = parsedDate.getFullYear().toString();
    const monthName = parsedDate.toLocaleString('en-US', { month: 'long' }); // "February"
    const day = parsedDate.getDate().toString().padStart(2, '0'); // "03"

    // Create nested folders: Dispatch/2026/February/03/
    const yearFolderId = await findOrCreateFolder(year, DISPATCH_DRIVE_ID);
    const monthFolderId = await findOrCreateFolder(monthName, yearFolderId);
    const dayFolderId = await findOrCreateFolder(day, monthFolderId);

    // Safe driver name for filename (replace non-alphanumeric with underscore)
    const driverSafe = driver.replace(/[^a-zA-Z0-9]/g, '_').trim() || 'Unknown';

    // Upload PDF
    const pdfBuffer = Buffer.from(pdfBase64, 'base64');
    const pdfFilename = `${driverSafe}.pdf`;

    const pdfResponse = await drive.files.create({
      requestBody: {
        name: pdfFilename,
        parents: [dayFolderId],
        description,
      },
      media: {
        mimeType: 'application/pdf',
        body: Readable.from(pdfBuffer),
      },
      supportsAllDrives: true,
      fields: 'id, webViewLink',
    });

    // Upload JSON data backup
    const jsonFilename = `${driverSafe}_Data.json`;
    const jsonBuffer = Buffer.from(jsonData, 'utf-8');

    const jsonResponse = await drive.files.create({
      requestBody: {
        name: jsonFilename,
        parents: [dayFolderId],
        description,
      },
      media: {
        mimeType: 'application/json',
        body: Readable.from(jsonBuffer),
      },
      supportsAllDrives: true,
      fields: 'id, webViewLink',
    });

    // --- MILEAGE TRACKING ---
    // If we have distance and a trailer, update the trailer's mileage
    if (distance && trailerId) {
      try {
        // Parse "123 mi" or "123.5 mi" to number
        const miles = parseFloat(distance.replace(/[^0-9.]/g, ''));
        if (!isNaN(miles) && miles > 0) {
          // Identify the exact trailer (trailerId might be "TR-10" or "10" or "Trailer - ...")
          // Logic: We sent "TR-xx" or full string. Repo find(v => v.unitId === unitId) requires exact match usually?
          // Actually repo generally expects the raw ID (e.g. "10").
          // Use a helper logic to find the vehicle by containing ID if possible, or just assume format match.
          // DispatchClient sends: route.trailer.split(' - ')[0].
          // If display ID is "TR-10", repo needs "10"?
          // getDisplayUnitId adds prefix. repo stores RAW.
          // We need to strip prefix if it exists.

          let rawId = trailerId;
          if (rawId.includes('-')) {
            rawId = rawId.split('-')[1]; // "TR-10" -> "10"
          }

          console.log(`Loggit trailer mileage: ID=${rawId}, Miles=${miles}`);
          await googleSheetsRepo.incrementVehicleMileage(rawId, Math.round(miles));
        }
      } catch (mileageError) {
        console.error('Failed to update trailer mileage (non-blocking):', mileageError);
        // Do not fail the request - PDF is saved.
      }
    }

    return NextResponse.json({
      success: true,
      pdfFileId: pdfResponse.data.id,
      pdfWebViewLink: pdfResponse.data.webViewLink || `https://drive.google.com/file/d/${pdfResponse.data.id}/view`,
      jsonFileId: jsonResponse.data.id,
      filename: pdfFilename,
      uploadedByEmail: userEmail,
    });
  } catch (error) {
    console.error('Error saving dispatch to Drive:', error);

    const message =
      error instanceof Error ? error.message : 'Failed to save to Drive';

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
