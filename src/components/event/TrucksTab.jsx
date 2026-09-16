import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Truck as TruckIcon, Plus, Pencil, Trash2, Ruler, Weight, User, DollarSign, Calendar } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import ConfirmDeleteDialog from "@/components/ConfirmDeleteDialog";

const TYPE_LABELS = {
  box_truck: "Box Truck", semi: "Semi", trailer: "Trailer",
  sprinter_van: "Sprinter Van", pickup: "Pickup", flatbed: "Flatbed", other: "Other",
};

const EMPTY_FORM = { pickup_date: "", return_date: "", driver: "", cost: "", notes: "" };

export default function TrucksTab({ eventId, trucks, onRefresh, isAdmin }) {
  const { toast } = useToast();
  const [library, setLibrary] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedTruckId, setSelectedTruckId] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    base44.entities.Truck.list("-created_date").then(setLibrary).catch(() => {});
  }, []);

  const libraryMap = {};
  library.forEach((t) => { libraryMap[t.id] = t; });

  const availableTrucks = library.filter((t) => !trucks.some((et) => et.truck_id === t.id));

  async function handleAdd() {
    if (!selectedTruckId) return;
    setSaving(true);
    const truck = libraryMap[selectedTruckId];
    try {
      await base44.entities.EventTruck.create({
        event_id: eventId,
        truck_id: selectedTruckId,
        truck_name: truck.truck_name,
      });
      setShowAdd(false);
      setSelectedTruckId("");
      onRefresh();
    } catch {
      toast({ title: "Failed to assign truck", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  function openEdit(et) {
    setEditing(et);
    setForm({
      pickup_date: et.pickup_date || "",
      return_date: et.return_date || "",
      driver: et.driver || "",
      cost: et.cost ?? "",
      notes: et.notes || "",
    });
  }

  async function handleSave() {
    setSaving(true);
    const payload = { ...form };
    if (payload.cost === "" || payload.cost == null) delete payload.cost;
    else payload.cost = Number(payload.cost);
    if (!payload.pickup_date) delete payload.pickup_date;
    if (!payload.return_date) delete payload.return_date;
    try {
      await base44.entities.EventTruck.update(editing.id, payload);
      setEditing(null);
      onRefresh();
    } catch {
      toast({ title: "Failed to update truck", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    await base44.entities.EventTruck.delete(deleteTarget.id);
    setDeleteTarget(null);
    onRefresh();
  }

  const totalCost = trucks.reduce((sum, et) => sum + (et.cost || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Trucks Assigned to This Event</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {trucks.length} truck{trucks.length !== 1 ? "s" : ""} tagged
            {totalCost > 0 && ` · $${totalCost.toLocaleString()} total rental cost`}
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)} size="sm" className="gap-2">
          <Plus className="h-4 w-4" /> Tag Truck
        </Button>
      </div>

      {trucks.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <TruckIcon className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No trucks tagged to this event yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trucks.map((et) => {
            const truck = libraryMap[et.truck_id] || {};
            return (
              <div key={et.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <TruckIcon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-sm leading-tight">{et.truck_name}</p>
                      {truck.type && <p className="text-xs text-muted-foreground mt-0.5">{TYPE_LABELS[truck.type] || truck.type}</p>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(et)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(et)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {(truck.truck_length || truck.box_length || truck.box_width || truck.box_height || truck.payload_capacity) && (
                  <div className="rounded-lg bg-muted/50 p-2.5 space-y-1 text-xs">
                    <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                      <Ruler className="h-3 w-3" /> Dimensions
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pl-4">
                      {truck.truck_length && <span>Overall: {truck.truck_length} ft</span>}
                      {truck.box_length && <span>Box L: {truck.box_length} ft</span>}
                      {truck.box_width && <span>Box W: {truck.box_width} ft</span>}
                      {truck.box_height && <span>Box H: {truck.box_height} ft</span>}
                      {truck.payload_capacity && (
                        <span className="flex items-center gap-1"><Weight className="h-3 w-3" />{Number(truck.payload_capacity).toLocaleString()} lbs</span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1 border-t border-border">
                  {(et.pickup_date || et.return_date) && (
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{et.pickup_date || "—"} → {et.return_date || "—"}</span>
                  )}
                  {et.driver && <span className="flex items-center gap-1"><User className="h-3 w-3" />{et.driver}</span>}
                  {et.cost != null && <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{Number(et.cost).toLocaleString()}</span>}
                </div>

                {et.notes && <p className="text-xs text-muted-foreground line-clamp-2">{et.notes}</p>}
              </div>
            );
          })}
        </div>
      )}

      {/* Add dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Tag a Truck to This Event</DialogTitle></DialogHeader>
          {library.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              No trucks in your library yet. An admin can add trucks on the Trucks page first.
            </p>
          ) : availableTrucks.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">All library trucks are already tagged to this event.</p>
          ) : (
            <div className="space-y-2">
              <Label>Select a Truck</Label>
              <Select value={selectedTruckId} onValueChange={setSelectedTruckId}>
                <SelectTrigger><SelectValue placeholder="Choose a truck..." /></SelectTrigger>
                <SelectContent>
                  {availableTrucks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.truck_name} {t.rental_company ? `· ${t.rental_company}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving || !selectedTruckId}>
              {saving ? "Tagging..." : "Tag Truck"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing?.truck_name} — Rental Details</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-2">
            <div>
              <Label>Pickup Date</Label>
              <Input type="date" value={form.pickup_date} onChange={(e) => setForm({ ...form, pickup_date: e.target.value })} />
            </div>
            <div>
              <Label>Return Date</Label>
              <Input type="date" value={form.return_date} onChange={(e) => setForm({ ...form, return_date: e.target.value })} />
            </div>
            <div>
              <Label>Driver</Label>
              <Input value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} />
            </div>
            <div>
              <Label>Rental Cost</Label>
              <Input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        onConfirm={handleDelete}
        title="Remove Truck from Event?"
        itemName={deleteTarget?.truck_name}
        description={<>This removes the truck assignment from this event. The truck stays in your library.</>}
      />
    </div>
  );
}