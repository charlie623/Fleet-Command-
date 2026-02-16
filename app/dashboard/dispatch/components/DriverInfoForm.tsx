import { useMemo } from 'react';
import { Input } from '@/components/ui/Input';
import { FormLabel } from '@/components/ui/FormLabel';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Vehicle } from '@/types/vehicle';
import { getCompatibleTrailers, getDisplayUnitId } from '@/lib/fleet-logic';

/**
 * Format minutes as a human-readable duration
 */
function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return hrs === 1 ? '1 hr' : `${hrs} hr`;
  return hrs === 1 ? `1 hr ${mins} min` : `${hrs} hr ${mins} min`;
}

interface DriverInfoFormProps {
  driver: string;
  truck: string;
  trailer: string;
  driveTime: string;
  deliveryDate?: string;
  isCalculatingDriveTime?: boolean;
  onDriverChange: (value: string) => void;
  onTruckChange: (value: string) => void;
  onTrailerChange: (value: string) => void;
  onDeliveryDateChange: (value: string) => void;
  vehicles?: Vehicle[]; // Optional to support legacy usage if any
}

export function DriverInfoForm({
  driver,
  truck,
  trailer,
  driveTime: _driveTime,
  deliveryDate = new Date().toISOString().split('T')[0],
  isCalculatingDriveTime: _isCalculatingDriveTime = false,
  onDriverChange,
  onTruckChange,
  onTrailerChange,
  onDeliveryDateChange,
  vehicles = [],
}: DriverInfoFormProps) {

  // Filter Trucks
  const trucks = useMemo(() => {
    return vehicles
      .filter(v => v.type === 'Truck' && v.status !== 'Inactive')
      .sort((a, b) => parseInt(a.unitId) - parseInt(b.unitId)); // Rough sort
  }, [vehicles]);

  // Find currently selected truck object to determine compatibility
  const selectedTruckWithId = useMemo(() => {
    // Try to match the current text value to a vehicle
    // Value format expectation: "UnitID - Description" or just "Description"
    return trucks.find(t =>
      truck === `${getDisplayUnitId(t)} - ${t.description}` ||
      truck === t.description ||
      truck === t.unitId
    );
  }, [trucks, truck]);

  // Filter Trailers based on selected truck
  const trailers = useMemo(() => {
    const allTowables = vehicles.filter(v =>
      ['Trailer', 'Skid Loader', 'UTV'].includes(v.type) &&
      v.status !== 'Inactive'
    );

    if (selectedTruckWithId) {
      return getCompatibleTrailers(selectedTruckWithId, allTowables);
    }

    return allTowables;
  }, [vehicles, selectedTruckWithId]);

  return (
    <div className="bg-card border border-border rounded-lg p-4 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Driver (required) */}
        <div>
          <FormLabel htmlFor="driver" required>Driver</FormLabel>
          <Input
            id="driver"
            value={driver}
            onChange={(e) => onDriverChange(e.target.value)}
            placeholder="Driver name"
            className={`bg-background/50 border-input/50 focus:bg-background transition-colors ${!driver.trim() ? 'border-destructive ring-1 ring-destructive/20' : ''}`}
          />
        </div>

        {/* Delivery Date */}
        <div>
          <FormLabel htmlFor="deliveryDate">Delivery Date</FormLabel>
          <Input
            id="deliveryDate"
            type="date"
            value={deliveryDate}
            onChange={(e) => onDeliveryDateChange(e.target.value)}
            className="bg-background/50 border-input/50 focus:bg-background transition-colors"
          />
        </div>

        {/* Truck Selection */}
        <div>
          <FormLabel htmlFor="truck">Truck #</FormLabel>
          {trucks.length > 0 ? (
            <Select
              value={truck}
              onValueChange={onTruckChange}
            >
              <SelectTrigger className="bg-background/50 border-input/50 focus:ring-primary/20">
                <SelectValue placeholder="Select Truck" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] dark:bg-[#1e293b]">
                {trucks.map((t) => (
                  <SelectItem key={t.unitId} value={`${getDisplayUnitId(t)} - ${t.description}`}>
                    <span className="font-medium">{getDisplayUnitId(t)}</span>
                    <span className="text-muted-foreground ml-2 text-xs">
                      {t.description}
                      {t.towingCapacity ? ` • Cap: ${(t.towingCapacity / 1000).toFixed(1)}k` : ''}
                    </span>
                  </SelectItem>
                ))}
                <SelectItem value="Rental - Enterprise">Rental - Enterprise</SelectItem>
                <SelectItem value="Personal Vehicle">Personal Vehicle</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Input
              id="truck"
              value={truck}
              onChange={(e) => onTruckChange(e.target.value)}
              placeholder="Truck number"
              className="bg-background/50 border-input/50"
            />
          )}
        </div>

        {/* Trailer Selection */}
        <div>
          <FormLabel htmlFor="trailer">
            Trailer Selection
            {selectedTruckWithId && (
              <span className="ml-2 text-[10px] text-emerald-500 font-medium px-1.5 py-0.5 bg-emerald-500/10 rounded-full">
                Filtered for {getDisplayUnitId(selectedTruckWithId)}
              </span>
            )}
          </FormLabel>
          {vehicles.length > 0 ? (
            <Select
              value={trailer}
              onValueChange={onTrailerChange}
              disabled={!truck && trailers.length > 20} // Optional: encourage truck selection first? No, let's keep it open.
            >
              <SelectTrigger className="bg-background/50 border-input/50 focus:ring-primary/20 w-full">
                <SelectValue placeholder="Select Trailer or Equipment" className="truncate" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] dark:bg-[#1e293b]">
                <SelectItem value="None">None</SelectItem>
                {trailers.map((t) => (
                  <SelectItem key={t.unitId} value={`${getDisplayUnitId(t)} - ${t.description}`}>
                    <span className="font-medium">{getDisplayUnitId(t)}</span>
                    <span className="text-muted-foreground ml-2 text-xs">
                      {t.description}
                      {t.gvw ? ` • ${t.gvw.toLocaleString()} lbs` : ''}
                    </span>
                  </SelectItem>
                ))}
                {/* Show Count of Hidden Items if Filtered */}
                {selectedTruckWithId && vehicles.filter(v => ['Trailer', 'Skid Loader', 'UTV'].includes(v.type)).length > trailers.length && (
                  <div className="p-2 text-xs text-center text-muted-foreground border-t border-border mt-1">
                    {vehicles.filter(v => ['Trailer', 'Skid Loader', 'UTV'].includes(v.type)).length - trailers.length} items incompatible with this truck
                  </div>
                )}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id="trailer"
              value={trailer}
              onChange={(e) => onTrailerChange(e.target.value)}
              placeholder="Trailer number"
              className="bg-background/50 border-input/50"
            />
          )}
        </div>
      </div>
    </div>
  );
}
