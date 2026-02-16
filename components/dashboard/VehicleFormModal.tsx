import { Vehicle, VehicleType } from "@/types/vehicle";
import { useState, useEffect } from "react";
import { X, Save, Search, Loader2 } from "lucide-react";
import { decodeVin } from "@/lib/api/vin-decoder";

interface VehicleFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: Vehicle) => Promise<void>;
    initialData?: Vehicle | null; // If null, it's Add mode
    allVehicles?: Vehicle[];
}

const EMPTY_VEHICLE: Partial<Vehicle> = {
    type: 'Truck',
    year: new Date().getFullYear(),
    currentMiles: 0,
    lastServicedMiles: 0,
    currentHours: 0,
    lastServicedHours: 0,
};

export function VehicleFormModal({ isOpen, onClose, onSubmit, initialData, allVehicles }: VehicleFormModalProps) {
    const [formData, setFormData] = useState<Partial<Vehicle>>(EMPTY_VEHICLE);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDecoding, setIsDecoding] = useState(false);
    const isEdit = !!initialData;
    const isSkid = formData.type === 'Skid Loader';

    useEffect(() => {
        if (initialData) setFormData({ ...initialData });
        else setFormData({ ...EMPTY_VEHICLE });
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onSubmit(formData as Vehicle);
            onClose();
        } catch (err) {
            alert("Error saving vehicle");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDecode = async () => {
        if (!formData.vin || formData.vin.length < 17) {
            alert("Please enter a valid 17-character VIN.");
            return;
        }

        setIsDecoding(true);
        const data = await decodeVin(formData.vin);
        setIsDecoding(false);

        if (data) {
            setFormData(prev => ({
                ...prev,
                year: parseInt(data.year),
                description: `${data.make} ${data.model}`,
                type: data.type as VehicleType,
                fuelType: data.fuelType as any,
                gvw: data.gvw ? parseInt(data.gvw.replace(/\D/g, '')) : prev.gvw
            }));
        } else {
            alert("Could not decode VIN. Please enter details manually.");
        }
    };

    const handleChange = (field: keyof Vehicle, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="bg-primary px-6 py-4 flex justify-between items-center text-white">
                    <h2 className="text-xl font-bold">{isEdit ? `Edit ${formData.unitId}` : "Add New Vehicle"}</h2>
                    <button onClick={onClose} className="hover:bg-white/20 p-1 rounded transition"><X className="w-5 h-5" /></button>
                </div>

                {/* Content */}
                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[80vh]">

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                        {/* Type */}
                        <div className="form-group">
                            <label>Vehicle Type</label>
                            <select
                                value={formData.type}
                                onChange={e => handleChange('type', e.target.value)}
                                className="w-full border p-2 rounded"
                                required
                            >
                                <option value="Truck">Truck</option>
                                <option value="Car">Car</option>
                                <option value="Trailer">Trailer</option>
                                <option value="Skid Loader">Skid Loader</option>
                                <option value="UTV">UTV</option>
                            </select>
                        </div>

                        {/* Fuel Type (Conditional or Always show?) Show for motorized */}
                        {(formData.type === 'Truck' || formData.type === 'Car' || formData.type === 'Skid Loader' || formData.type === 'UTV') && (
                            <div className="form-group">
                                <label>Fuel Type</label>
                                <select
                                    value={formData.fuelType || 'Gas'}
                                    onChange={e => handleChange('fuelType', e.target.value)}
                                    className="w-full border p-2 rounded"
                                >
                                    <option value="Gas">Gas</option>
                                    <option value="Diesel">Diesel</option>
                                    <option value="Farm Diesel">Farm Diesel</option>
                                    <option value="Electric">Electric</option>
                                    <option value="Propane">Propane</option>
                                </select>
                            </div>
                        )}

                        <div className="form-group"><label>Unit ID</label><input required type="text" className="w-full border p-2 rounded" value={formData.unitId || ''} onChange={e => handleChange('unitId', e.target.value)} placeholder="TR-101" /></div>

                        {/* VIN Field with Autoset */}
                        <div className="form-group sm:col-span-2">
                            <label>VIN (Vehicle Identification Number)</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className="w-full border p-2 rounded font-mono uppercase"
                                    value={formData.vin || ''}
                                    onChange={e => handleChange('vin', e.target.value)}
                                    placeholder="Enter 17-digit VIN"
                                    maxLength={17}
                                />
                                <button
                                    type="button"
                                    onClick={handleDecode}
                                    disabled={!formData.vin || formData.vin.length < 17 || isDecoding}
                                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 font-bold whitespace-nowrap"
                                >
                                    {isDecoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                                    Decode VIN
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Auto-fills Year, Make, Model, Fuel Type, and GVW from NHTSA database.</p>
                        </div>

                        <div className="form-group"><label>Year</label><input required type="number" className="w-full border p-2 rounded" value={formData.year || ''} onChange={e => handleChange('year', parseInt(e.target.value))} /></div>
                        <div className="form-group"><label>Description</label><input required type="text" className="w-full border p-2 rounded" value={formData.description || ''} onChange={e => handleChange('description', e.target.value)} placeholder="Make / Model" /></div>

                        <div className="form-group"><label>Plate #</label><input type="text" className="w-full border p-2 rounded" value={formData.plate || ''} onChange={e => handleChange('plate', e.target.value)} /></div>
                        <div className="form-group"><label>GVW (lbs)</label><input type="number" className="w-full border p-2 rounded" value={formData.gvw || 0} onChange={e => handleChange('gvw', parseInt(e.target.value))} /></div>

                        <div className="form-group">
                            <label>Registration Expiry</label>
                            <input type="date" className="w-full border p-2 rounded" value={formData.registrationExpiry || ''} onChange={e => handleChange('registrationExpiry', e.target.value)} />
                        </div>

                        <div className="form-group"><label>Towing Capacity (lbs)</label><input type="number" className="w-full border p-2 rounded" value={formData.towingCapacity || 0} onChange={e => handleChange('towingCapacity', parseInt(e.target.value))} /></div>

                        <div className="form-group">
                            <label>Hitch Type</label>
                            <select
                                value={formData.hitchType || 'None'}
                                onChange={e => handleChange('hitchType', e.target.value)}
                                className="w-full border p-2 rounded"
                            >
                                <option value="None">None / N/A</option>
                                <option value="Ball">Ball Hitch</option>
                                <option value="Pintle">Pintle Hook</option>
                                <option value="Gooseneck">Gooseneck</option>
                                <option value="Fifth Wheel">Fifth Wheel</option>
                            </select>
                        </div>

                        <div className="form-group sm:col-span-2 bg-gray-50 p-3 rounded border border-gray-200">
                            <label className="flex items-center gap-2">
                                Compatible Trailers (IDs)
                                <span className="text-xs font-normal text-gray-500 bg-white px-2 py-0.5 rounded border">For Towing Matrix</span>
                            </label>
                            <input
                                type="text"
                                className="w-full border p-2 rounded mt-1"
                                placeholder="e.g. 7, 11, 15 (Comma separated trailer IDs)"
                                value={formData.compatibleTrailers || ''}
                                onChange={e => handleChange('compatibleTrailers', e.target.value)}
                            />
                            <div className="flex flex-wrap gap-2 mt-2">
                                {allVehicles?.filter(v =>
                                    (v.type === 'Trailer' || v.type === 'UTV') && v.unitId !== formData.unitId
                                ).sort((a, b) => {
                                    const aNum = parseInt(a.unitId.replace(/\D/g, '') || "0");
                                    const bNum = parseInt(b.unitId.replace(/\D/g, '') || "0");
                                    return aNum - bNum;
                                }).map(v => {
                                    const currentList = formData.compatibleTrailers ? formData.compatibleTrailers.split(',').map(s => s.trim()) : [];
                                    const isSelected = currentList.includes(v.unitId);

                                    return (
                                        <button
                                            key={v.unitId}
                                            type="button"
                                            onClick={() => {
                                                const list = formData.compatibleTrailers ? formData.compatibleTrailers.split(',').map(s => s.trim()).filter(s => s) : [];
                                                if (list.includes(v.unitId)) {
                                                    // Remove
                                                    const newList = list.filter(id => id !== v.unitId);
                                                    handleChange('compatibleTrailers', newList.join(', '));
                                                } else {
                                                    // Add
                                                    list.push(v.unitId);
                                                    // Optional: Sort numerically
                                                    list.sort((a, b) => parseInt(a.replace(/\D/g, '') || "0") - parseInt(b.replace(/\D/g, '') || "0"));
                                                    handleChange('compatibleTrailers', list.join(', '));
                                                }
                                            }}
                                            className={`px-2 py-1 text-xs font-bold rounded border transition-colors ${isSelected
                                                ? 'bg-primary text-white border-primary'
                                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                                                }`}
                                        >
                                            {isSelected ? '✓ ' : '+ '}{v.unitId}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="border-t pt-4">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Service Data ({isSkid ? 'Hours' : 'Miles'})</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="form-group">
                                <label>Last Service Date</label>
                                <input type="date" className="w-full border p-2 rounded" value={formData.lastServicedDate || ''} onChange={e => handleChange('lastServicedDate', e.target.value)} />
                            </div>

                            {isSkid ? (
                                <>
                                    <div className="form-group"><label>Last Service Hours</label><input type="number" className="w-full border p-2 rounded" value={formData.lastServicedHours || 0} onChange={e => handleChange('lastServicedHours', parseInt(e.target.value))} /></div>
                                    <div className="form-group"><label>Current Hours</label><input type="number" className="w-full border p-2 rounded" value={formData.currentHours || 0} onChange={e => handleChange('currentHours', parseInt(e.target.value))} /></div>
                                </>
                            ) : (
                                <>
                                    <div className="form-group"><label>Last Service Miles</label><input type="number" className="w-full border p-2 rounded" value={formData.lastServicedMiles || 0} onChange={e => handleChange('lastServicedMiles', parseInt(e.target.value))} /></div>
                                    <div className="form-group"><label>Current Miles</label><input type="number" className="w-full border p-2 rounded" value={formData.currentMiles || 0} onChange={e => handleChange('currentMiles', parseInt(e.target.value))} /></div>
                                </>
                            )}
                        </div>

                        {/* Service Notes Trigger */}
                        <div className="mt-4 bg-blue-50 p-4 rounded-md border border-blue-100">
                            <label className="text-sm font-bold text-blue-800">🔧 add Service Log Entry (Optional)</label>
                            <input
                                type="text"
                                className="w-full border p-2 rounded mt-1 bg-white"
                                placeholder="e.g. Oil Change, Filter Replacement..."
                                value={formData.serviceNotes || ''}
                                onChange={e => handleChange('serviceNotes', e.target.value)}
                            />
                            <p className="text-xs text-blue-600 mt-1">
                                Entering text here or changing the "Last Service Date" will create a record in the Service History log.
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 mt-8">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-gray-700 font-bold hover:bg-gray-100 rounded">Cancel</button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-6 py-2 bg-secondary text-white font-bold rounded hover:bg-primary transition flex items-center gap-2"
                        >
                            {isSubmitting ? 'Saving...' : <><Save className="w-4 h-4" /> Save Vehicle</>}
                        </button>
                    </div>
                </form>
            </div>

            <style jsx>{`
        .form-group label { display: block; font-size: 0.8rem; font-weight: 700; color: #555; margin-bottom: 4px; }
      `}</style>
        </div>
    );
}
