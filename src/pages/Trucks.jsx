import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Truck as TruckIcon, Plus, Pencil, Trash2, Ruler, Weight } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import ConfirmDeleteDialog from "@/components/ConfirmDeleteDialog";

const TYPE_LABELS = {
  box_truck: "Box Truck",
  semi: "Semi",
  trailer: "Trailer",
  sprinter_van: "Sprinter Van",
  pickup: "Pickup",
  flatbed: "Flatbed",
  other: "Other",
};

const EMPTY_FORM = {
  truck_name: "", type: "box_truck", rental_company: "",
  truck_length: "", box_length: "", box_height: "", box_width: "",
  payload_capacity: "", license_plate: "", vin: "", notes: "",
};

export default function Trucks() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const results = await base44.entities.Truck.list("-created_date");
    setTrucks(results);
    setLoading(false);
  }

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(t) {
    setEditing(t);
    setForm({ ...EMPTY_FORM, ...t });
    setDialogOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    const payload = { ...form };
    ["truck_length", "box_length", "box_height", "box_width", "payload_capacity"].forEach((k) => {
      if (payload[k] === "" || payload[k] == null) delete payload[k];
      else payload[k] = Number(payload[k]);
    });
    if (editing) {
      await base44.entities.Truck.update(editing.id, payload);
    } else {
      await base44.entities.Truck.create(payload);
    }
    setSaving(false);
    setDialogOpen(false);
    load();
  }

  async function handleDelete() {
    await base44.entities.Truck.delete(deleteTarget.id);
    setDeleteTarget(null);
    load();
  }

  const filtered = trucks.filter((t) =>
    t.truck_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.rental_company?.toLowerCase().includes(search.toLowerCase()) ||
    t.license_plate?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Trucks</h1>
          <p className="text-muted-foreground text-sm mt-1">Rental truck library — tag these to events to track where each vehicle goes</p>
        </div>
        {isAdmin && (
          <Button onClick={openNew} className="gap-2">
            <Plus className="h-4 w-4" /> Add Truck
          </Button>
        )}
      </div>

      <Input
        placeholder="Search trucks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-16 text-center">
          <TruckIcon className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground mb-4">{search ? "No trucks match your search" : "No trucks in your library yet"}</p>
          {isAdmin && !search && (
            <Button onClick={openNew} className="gap-2">
              <Plus className="h-4 w-4" /> Add Your First Truck
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <div key={t.id} className="bg-card border border-border rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <TruckIcon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm leading-tight">{t.truck_name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{TYPE_LABELS[t.type] || t.type}</p>
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(t)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(t)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {t.rental_company && (
                <p className="text-xs text-muted-foreground truncate">{t.rental_company}</p>
              )}

              {(t.truck_length || t.box_length || t.box_height || t.box_width || t.payload_capacity) && (
                <div className="rounded-lg bg-muted/50 p-2.5 space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                    <Ruler className="h-3 w-3" /> Dimensions
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pl-4">
                    {t.truck_length && <span>Overall: {t.truck_length} ft</span>}
                    {t.box_length && <span>Box L: {t.box_length} ft</span>}
                    {t.box_width && <span>Box W: {t.box_width} ft</span>}
                    {t.box_height && <span>Box H: {t.box_height} ft</span>}
                    {t.payload_capacity && (
                      <span className="flex items-center gap-1"><Weight className="h-3 w-3" />{Number(t.payload_capacity).toLocaleString()} lbs</span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                {t.license_plate && <span>Plate: {t.license_plate}</span>}
                {t.vin && <span className="truncate">VIN: {t.vin}</span>}
              </div>

              {t.notes && (
                <p className="text-xs text-muted-foreground border-t border-border pt-2 line-clamp-2">{t.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        onConfirm={handleDelete}
        title="Delete Truck?"
        itemName={deleteTarget?.truck_name}
        description={<>This will remove <strong>{deleteTarget?.truck_name}</strong> from your truck library. Existing event assignments will keep their records.</>}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Truck" : "Add Truck"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <div className="sm:col-span-2">
              <Label>Truck Name / Identifier *</Label>
              <Input value={form.truck_name} onChange={(e) => setForm({ ...form, truck_name: e.target.value })} />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABELS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Rental Company</Label>
              <Input value={form.rental_company} onChange={(e) => setForm({ ...form, rental_company: e.target.value })} />
            </div>

            <div className="sm:col-span-2 pt-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Dimensions</p>
            </div>
            <div>
              <Label>Overall Truck Length (ft)</Label>
              <Input type="number" value={form.truck_length} onChange={(e) => setForm({ ...form, truck_length: e.target.value })} />
            </div>
            <div>
              <Label>Payload Capacity (lbs)</Label>
              <Input type="number" value={form.payload_capacity} onChange={(e) => setForm({ ...form, payload_capacity: e.target.value })} />
            </div>
            <div>
              <Label>Box / Cargo Length (ft)</Label>
              <Input type="number" value={form.box_length} onChange={(e) => setForm({ ...form, box_length: e.target.value })} />
            </div>
            <div>
              <Label>Box / Cargo Width (ft)</Label>
              <Input type="number" value={form.box_width} onChange={(e) => setForm({ ...form, box_width: e.target.value })} />
            </div>
            <div>
              <Label>Box / Cargo Height (ft)</Label>
              <Input type="number" value={form.box_height} onChange={(e) => setForm({ ...form, box_height: e.target.value })} />
            </div>

            <div className="sm:col-span-2 pt-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Identification</p>
            </div>
            <div>
              <Label>License Plate</Label>
              <Input value={form.license_plate} onChange={(e) => setForm({ ...form, license_plate: e.target.value })} />
            </div>
            <div>
              <Label>VIN</Label>
              <Input value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.truck_name}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}