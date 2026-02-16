'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { Vehicle } from '@/types/vehicle';
import { getCompatibleTrailers } from '@/lib/fleet-logic';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import BackButton from './components/BackButton';
import { Button } from '@/components/ui/Button';
import { PageTitle, SectionTitle } from '@/components/ui/typography';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { DriverInfoForm } from './components/DriverInfoForm';
import { SortableStopCard } from './components/SortableStopCard';
import { RouteTimeSummary } from './components/RouteTimeSummary';
import { RouteTimeline } from './components/RouteTimeline';
import { RouteActions } from './components/RouteActions';
import { DispatchHistoryPanel } from './components/DispatchHistoryPanel';
import { DispatchPdfPreviewModal } from './components/DispatchPdfPreviewModal';
import { DispatchSaveSuccessModal, SaveSuccessData } from './components/DispatchSaveSuccessModal';
import { DispatchRoute, Stop, createEmptyRoute, createEmptyStop, initializeRouteStops } from './lib/types';
import { calculateRouteTimes } from './lib/time-utils';
import { openFullRoute, openSingleLeg } from './lib/maps-utils';
import { generateDispatchPdfBase64 } from './lib/export-dispatch-pdf';


// Hooks
import { usePdfPreview } from './hooks/usePdfPreview';
import { useDispatchFavorites } from './hooks/useDispatchFavorites';
import { useDispatchHistory } from './hooks/useDispatchHistory';
import { useDispatchSession } from './hooks/useDispatchSession';
import { Plus, History, Printer, ChevronDown, ChevronUp } from 'lucide-react';

export default function DispatchClient({ vehicles }: { vehicles: Vehicle[] }) {
  useEffect(() => {
    // console.log(`DispatchClient: Mounted with ${vehicles?.length} vehicles.`);
    // return () => console.log("DispatchClient: Unmounted");
  }, [vehicles]);

  const [route, setRoute] = useState<DispatchRoute>(createEmptyRoute);
  const [isCalculatingDriveTime, setIsCalculatingDriveTime] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSavingToDrive, setIsSavingToDrive] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [hasRecoveredSession, setHasRecoveredSession] = useState(false);
  const [pdfFilename, setPdfFilename] = useState('');
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(true);

  // Save success modal state
  const [saveSuccessData, setSaveSuccessData] = useState<SaveSuccessData | null>(null);

  // PDF preview state
  const { previewPdfUrl, setPreviewPdfUrl, clearPreview } = usePdfPreview();

  // Hooks for persistence
  const { loadSession, autoSave, clearSession, hasSession } = useDispatchSession();
  const {
    drafts,
    addOrUpdateHistory,
    removeFromHistory,
    clearAllDrafts,
    draftCount,
  } = useDispatchHistory();
  const { favorites, saveFavorite } = useDispatchFavorites();

  // Track if we've initialized to avoid double-init
  const hasInitialized = useRef(false);
  // Track if we need to recalculate drive times (after session/draft load)
  const [needsRecalculation, setNeedsRecalculation] = useState(false);

  // Initialize: load session or create empty route
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Try to restore session
    const savedRoute = loadSession();
    if (savedRoute && savedRoute.stops.length > 0) {
      setRoute(savedRoute);
      setHasRecoveredSession(true);
      setNeedsRecalculation(true); // Trigger recalculation after load
    } else {
      // No session, create empty route with 3 stops (first stop gets default time)
      setRoute(prev => initializeRouteStops(prev, 3));
    }
  }, [loadSession]);

  // Auto-save route changes
  useEffect(() => {
    if (hasInitialized.current && route.stops.length > 0) {
      autoSave(route);
    }
  }, [route, autoSave]);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Calculate times based on first stop and drive time
  const driveTimeMinutes = parseInt(route.driveTime, 10) || 0;
  const calculatedTimes = calculateRouteTimes(route.stops, driveTimeMinutes, route.legDriveTimes);
  // totalDriveTimeStr removed for now until I verify property name

  // Count valid stops (have company or address)
  const validStops = route.stops.filter(s => s.company || s.address);
  const hasStops = validStops.length > 0;
  const hasValidRoute = validStops.some(s => s.address.trim());

  // Update route field
  const updateRoute = useCallback((field: keyof DispatchRoute, value: string) => {
    setRoute(prev => ({ ...prev, [field]: value }));
  }, []);

  // Calculate drive time from home base to address using Google Maps API
  const calculateDriveTime = useCallback(async (destination: string) => {
    if (!destination.trim()) return;

    setIsCalculatingDriveTime(true);
    try {
      const response = await fetch('/api/dispatch/drive-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.minutes) {
          setRoute(prev => ({
            ...prev,
            driveTime: String(data.minutes),
            distance: data.distance || prev.distance // formatting "142 mi"
          }));
        }
      }
    } catch (error) {
      console.error('Failed to calculate drive time:', error);
    } finally {
      setIsCalculatingDriveTime(false);
    }
  }, []);

  // Calculate drive times between all stops
  const calculateLegDriveTimes = useCallback(async (stops: Stop[]) => {
    // Use same filter as time calculations: company OR address
    const validStops = stops.filter(s => s.company || s.address);

    // Need at least 2 stops with addresses to calculate drive times
    const stopsWithAddresses = validStops.filter(s => s.address.trim());
    if (stopsWithAddresses.length < 2) {
      setRoute(prev => ({ ...prev, legDriveTimes: [] }));
      return;
    }

    const newLegTimes: number[] = [];

    // Calculate drive time between each consecutive pair of valid stops
    for (let i = 0; i < validStops.length - 1; i++) {
      const origin = validStops[i].address.trim();
      const destination = validStops[i + 1].address.trim();

      // If either stop is missing address, push 0
      if (!origin || !destination) {
        newLegTimes.push(0);
        continue;
      }

      try {
        const response = await fetch('/api/dispatch/drive-time', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin, destination }),
        });

        if (response.ok) {
          const data = await response.json();
          newLegTimes.push(data.minutes || 0);
        } else {
          newLegTimes.push(0);
        }
      } catch (err) {
        console.error('Drive time API error:', err);
        newLegTimes.push(0);
      }
    }

    setRoute(prev => ({ ...prev, legDriveTimes: newLegTimes }));
  }, []);

  // Recalculate all drive times for a route (used after session/draft load)
  const recalculateAllDriveTimes = useCallback(async (stops: Stop[]) => {
    const validStops = stops.filter(s => s.company || s.address);

    // Calculate drive time from home to first stop
    const firstStopWithAddress = validStops.find(s => s.address.trim());
    if (firstStopWithAddress) {
      await calculateDriveTime(firstStopWithAddress.address);
    }

    // Calculate leg drive times between stops
    await calculateLegDriveTimes(stops);
  }, [calculateDriveTime, calculateLegDriveTimes]);

  // Trigger recalculation when needed (after session/draft load)
  useEffect(() => {
    if (needsRecalculation && route.stops.length > 0) {
      setNeedsRecalculation(false);
      recalculateAllDriveTimes(route.stops);
    }
  }, [needsRecalculation, route.stops, recalculateAllDriveTimes]);

  // Update a specific stop
  const updateStop = useCallback((stopId: string, field: keyof Stop, value: string) => {
    setRoute(prev => {
      const stopIndex = prev.stops.findIndex(s => s.id === stopId);
      const newStops = prev.stops.map((s, i) =>
        i === stopIndex ? { ...s, [field]: value } : s
      );

      // If updating an address, trigger drive time recalculations
      if (field === 'address' && value.trim()) {
        // If first stop, recalculate drive time from home base
        if (stopIndex === 0) {
          calculateDriveTime(value);
        }

        // Recalculate leg drive times for all stops
        calculateLegDriveTimes(newStops);
      }

      return { ...prev, stops: newStops };
    });
  }, [calculateDriveTime, calculateLegDriveTimes]);

  // Add a new stop
  const addStop = useCallback(() => {
    setRoute(prev => ({
      ...prev,
      stops: [...prev.stops, createEmptyStop()],
    }));
  }, []);

  // Delete a stop
  const deleteStop = useCallback((stopId: string) => {
    setRoute(prev => {
      const newStops = prev.stops.filter(s => s.id !== stopId);
      // Recalculate leg times after deletion
      calculateLegDriveTimes(newStops);
      return { ...prev, stops: newStops };
    });
  }, [calculateLegDriveTimes]);

  // Move stop up (button-based)
  const moveStopUp = useCallback((index: number) => {
    if (index <= 0) return;
    setRoute(prev => {
      const newStops = [...prev.stops];
      [newStops[index - 1], newStops[index]] = [newStops[index], newStops[index - 1]];

      // Recalculate leg times after reorder
      calculateLegDriveTimes(newStops);
      // Recalculate first stop drive time if position 0 changed
      if (index === 1 && newStops[0].address.trim()) {
        calculateDriveTime(newStops[0].address);
      }
      return { ...prev, stops: newStops };
    });
  }, [calculateLegDriveTimes, calculateDriveTime]);

  // Move stop down (button-based)
  const moveStopDown = useCallback((index: number) => {
    setRoute(prev => {
      if (index >= prev.stops.length - 1) return prev;
      const newStops = [...prev.stops];
      [newStops[index], newStops[index + 1]] = [newStops[index + 1], newStops[index]];

      // Recalculate leg times after reorder
      calculateLegDriveTimes(newStops);
      // Recalculate first stop drive time if position 0 changed
      if (index === 0 && newStops[0].address.trim()) {
        calculateDriveTime(newStops[0].address);
      }
      return { ...prev, stops: newStops };
    });
  }, [calculateLegDriveTimes, calculateDriveTime]);

  // Handle drag end (drag-and-drop reordering)
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setRoute(prev => {
        const oldIndex = prev.stops.findIndex(s => s.id === active.id);
        const newIndex = prev.stops.findIndex(s => s.id === over.id);
        const newStops = arrayMove(prev.stops, oldIndex, newIndex);

        // Recalculate leg times after reorder
        calculateLegDriveTimes(newStops);
        // Recalculate first stop drive time if position 0 changed
        if ((oldIndex === 0 || newIndex === 0) && newStops[0].address.trim()) {
          calculateDriveTime(newStops[0].address);
        }
        return { ...prev, stops: newStops };
      });
    }
  }, [calculateLegDriveTimes, calculateDriveTime]);

  // Start over - save current to history if has content, then reset
  const handleStartOver = useCallback(() => {
    // Save current route to history if it has content
    if (hasStops) {
      addOrUpdateHistory(route);
    }

    // Clear session and reset
    clearSession();
    setRoute(initializeRouteStops(createEmptyRoute(), 3));
    setHasRecoveredSession(false);
  }, [hasStops, route, addOrUpdateHistory, clearSession]);

  // Load a draft from history
  const handleLoadDraft = useCallback((draftRoute: DispatchRoute) => {
    setRoute(draftRoute);
    setNeedsRecalculation(true); // Trigger recalculation after load
  }, []);

  // Generate PDF and show preview
  const handleGeneratePdf = useCallback(async () => {
    setIsGeneratingPdf(true);
    try {
      const { base64, filename } = await generateDispatchPdfBase64({ route });
      setPdfFilename(filename);
      setPreviewPdfUrl(`data:application/pdf;base64,${base64}`);

      // Save to history after generating PDF
      addOrUpdateHistory(route);
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [route, addOrUpdateHistory, setPreviewPdfUrl]);

  // Open full route in Google Maps
  const handleOpenMaps = useCallback(() => {
    openFullRoute(route.stops);
  }, [route.stops]);

  // Save to Drive
  const handleSaveToDrive = useCallback(async () => {
    // Validate driver name is required
    if (!route.driver.trim()) {
      alert('Driver name is required to save to Drive.');
      return;
    }

    setIsSavingToDrive(true);
    try {
      // Generate PDF as base64
      const { base64: pdfBase64 } = await generateDispatchPdfBase64({ route });

      // Prepare JSON data (strip internal IDs for clean export)
      const exportData = {
        driver: route.driver,
        truck: route.truck,
        trailer: route.trailer,
        driveTime: route.driveTime,
        stops: route.stops
          .filter(s => s.company || s.address)
          .map(({ id, ...rest }) => rest), // Remove internal IDs
      };

      // Get today's date in ISO format
      const today = new Date().toISOString().split('T')[0];

      // Call the API
      const response = await fetch('/api/dispatch/save-to-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonData: JSON.stringify(exportData, null, 2),
          driver: route.driver.trim(),
          date: today,
          truckId: route.truck.split(' - ')[0], // Extract ID "T-14" -> "T-14" (repo handles match)
          trailerId: route.trailer !== 'None' ? route.trailer.split(' - ')[0] : undefined,
          distance: route.distance, // Send string "145 mi"
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to save to Drive');
      }

      // Save to local history and clear session
      addOrUpdateHistory(route);
      clearSession();

      // Build folder path for display
      const parsedDate = new Date(today + 'T12:00:00');
      const year = parsedDate.getFullYear();
      const monthName = parsedDate.toLocaleString('en-US', { month: 'long' });
      const day = parsedDate.getDate().toString().padStart(2, '0');
      const folderPath = `Dispatch / ${year} / ${monthName} / ${day}`;

      // Show success modal instead of alert
      setSaveSuccessData({
        filename: result.filename,
        folderPath,
        webViewLink: result.pdfWebViewLink,
      });
    } catch (error) {
      console.error('Failed to save to Drive:', error);
      alert(
        error instanceof Error
          ? `Failed to save: ${error.message}`
          : 'Failed to save to Drive. Please try again.'
      );
    } finally {
      setIsSavingToDrive(false);
    }
  }, [route, addOrUpdateHistory, clearSession]);

  // Handle "Start New Route" from success modal
  const handleStartNewAfterSave = useCallback(() => {
    setSaveSuccessData(null);
    setRoute(initializeRouteStops(createEmptyRoute(), 3));
    setHasRecoveredSession(false);
  }, []);

  // Handle "Continue Editing" from success modal
  const handleContinueEditing = useCallback(() => {
    setSaveSuccessData(null);
  }, []);

  return (
    <div className="font-sans min-h-screen px-4 py-6 pb-32 bg-page-background">
      <div className="max-w-3xl mx-auto">
        <BackButton />

        {/* Header buttons - fixed position on mobile to match back button */}
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 lg:hidden">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleGeneratePdf}
                disabled={!hasStops || isGeneratingPdf}
                className="flex items-center justify-center w-10 h-10 rounded-full shadow-lg border border-border/50 bg-card/90 backdrop-blur-md text-foreground hover:text-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Printer className="w-5 h-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Preview PDF</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="relative flex items-center justify-center w-10 h-10 rounded-full shadow-lg border border-border/50 bg-card/90 backdrop-blur-md text-foreground hover:text-primary transition-all"
              >
                <History className="w-5 h-5" />
                {draftCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-background">
                    {draftCount}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Drafts</TooltipContent>
          </Tooltip>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-8 lg:mt-4 mb-8 gap-4">
          <div>
            <PageTitle className="text-gray-900 dark:text-emerald-500">Dispatch</PageTitle>
            <p className="text-muted-foreground text-sm mt-1">
              Create driver information sheets for delivery routes
            </p>
          </div>

          {/* Desktop buttons */}
          <div className="hidden lg:flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleGeneratePdf}
                  disabled={!hasStops || isGeneratingPdf}
                  className="flex items-center justify-center w-9 h-9 rounded-full border border-border transition-colors bg-card hover:border-primary hover:text-primary text-foreground cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Preview PDF</TooltipContent>
            </Tooltip>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsHistoryOpen(true)}
              className="relative bg-card hover:bg-muted"
            >
              <History className="w-4 h-4 mr-2" />
              Drafts
              {draftCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center font-bold ring-2 ring-background">
                  {draftCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Driver Info Section */}
        <div className="flex items-center justify-between mb-4">
          <SectionTitle>Driver Information</SectionTitle>
          <button
            onClick={handleStartOver}
            className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors uppercase tracking-wide"
          >
            Start Over
          </button>
        </div>
        <DriverInfoForm
          driver={route.driver}
          truck={route.truck}
          trailer={route.trailer}
          driveTime={route.driveTime}
          deliveryDate={route.deliveryDate}
          isCalculatingDriveTime={isCalculatingDriveTime}
          onDriverChange={(val) => updateRoute('driver', val)}
          onTruckChange={(val) => updateRoute('truck', val)}
          onTrailerChange={(val) => updateRoute('trailer', val)}
          onDeliveryDateChange={(val) => updateRoute('deliveryDate', val)}
          vehicles={vehicles}
        />

        {/* Stops List with Drag and Drop */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={route.stops.map(s => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="mt-6 space-y-4">
              {route.stops.map((stop, index) => (
                <SortableStopCard
                  key={stop.id}
                  stop={stop}
                  index={index}
                  totalStops={route.stops.length}
                  favorites={favorites}
                  onUpdate={(field, value) => updateStop(stop.id, field, value)}
                  onDelete={() => deleteStop(stop.id)}
                  onMoveUp={() => moveStopUp(index)}
                  onMoveDown={() => moveStopDown(index)}
                  onOpenMap={() => openSingleLeg(route.stops, index)}
                  onSaveFavorite={saveFavorite}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <div className="flex justify-center mt-6 mb-8">
          <Button onClick={addStop} className="w-full sm:w-auto bg-[#74bc1f] hover:bg-[#5da618] text-white shadow-md hover:shadow-lg transition-all">
            <Plus className="w-4 h-4 mr-2" />
            Add Stop
          </Button>
        </div>

        {/* Time Summary */}
        <SectionTitle className="mb-4">Route Schedule</SectionTitle>
        <div className="bg-card border border-border rounded-lg p-4 shadow-sm">
          <RouteTimeSummary times={calculatedTimes} />
        </div>

        {/* Action Buttons */}
        <RouteActions
          className="mt-8"
          onGeneratePdf={handleGeneratePdf}
          onOpenMaps={handleOpenMaps}
          onSaveToDrive={handleSaveToDrive}
          hasStops={hasStops}
          hasValidRoute={hasValidRoute}
          isGeneratingPdf={isGeneratingPdf}
          isSaving={isSavingToDrive}
        />
      </div>

      {/* PDF Preview Modal */}
      <DispatchPdfPreviewModal
        isOpen={!!previewPdfUrl}
        onClose={clearPreview}
        previewPdfUrl={previewPdfUrl}
        filename={pdfFilename}
        truck={route.truck}
      />

      {/* History Panel */}
      <DispatchHistoryPanel
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        drafts={drafts}
        onLoadDraft={handleLoadDraft}
        onDeleteDraft={removeFromHistory}
        onClearAllDrafts={clearAllDrafts}
      />

      {/* Save Success Modal */}
      <DispatchSaveSuccessModal
        isOpen={!!saveSuccessData}
        onClose={handleContinueEditing}
        onStartNew={handleStartNewAfterSave}
        onPrint={handleGeneratePdf}
        data={saveSuccessData}
      />

      {/* Sticky Bottom Timeline */}
      <div className="fixed bottom-0 left-0 right-0 px-4 z-40" data-hide-on-screenshot>
        <div className="max-w-3xl mx-auto bg-card border border-border rounded-t-lg shadow-lg">
          {calculatedTimes.leaveTime ? (
            isTimelineExpanded ? (
              <button
                onClick={() => setIsTimelineExpanded(false)}
                className="w-full cursor-pointer"
              >
                <RouteTimeline times={calculatedTimes} stops={route.stops} className="mb-0 pt-6 pb-4 px-6" />
              </button>
            ) : (
              <button
                onClick={() => setIsTimelineExpanded(true)}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronUp className="w-4 h-4" />
                <span>Show Timeline</span>
              </button>
            )
          ) : (
            <p className="py-3 text-center text-sm text-muted-foreground">
              Enter a time for Stop 1 to see timeline
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
