import { useRef, useState } from "react";
import { Camera, Shield, Trash2, Upload, User } from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { PageHeader } from "@/components/facility-ui";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, defaultAvatarUrl, initials } from "@/lib/facilitycare";
import { roleDisplayLabel } from "@/components/facility-shell";
import { toast } from "sonner";

const MAX_FILE_SIZE_MB = 2;

/** Reads a File and resolves to a base-64 data URL. */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function MyProfilePage() {
  const { state, updateAvatar, saveUser } = useFacilityCare();
  const user = currentUser(state);

  const [preview, setPreview] = useState<string | null>(user.avatarUrl ?? null);
  const [isDragging, setIsDragging] = useState(false);
  const [name, setName] = useState(user.name);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are supported (JPEG, PNG, WebP, GIF).");
      return;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast.error(`Image must be smaller than ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setPreview(dataUrl);
      updateAvatar(user.id, dataUrl);
    } catch {
      toast.error("Failed to read image file.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // reset input so same file can be re-picked
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    updateAvatar(user.id, null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }
    saveUser({ ...user, name: name.trim() });
  };

  return (
    <FacilityShell>
      <PageHeader
        eyebrow="Account settings"
        title="My Profile"
        description="Update your profile photo, display name, and contact information."
      />

      <div className="grid gap-3.5 lg:grid-cols-[280px_1fr]">
        {/* ── Avatar Bento tile ── */}
        <Card className="flex flex-col justify-between rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-foreground">Profile Photo</h2>
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <Avatar className="h-16 w-16 ring-2 ring-border">
                  <AvatarImage
                    src={preview || defaultAvatarUrl(user.username ?? user.name)}
                    alt={user.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">
                    {initials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm"
                >
                  <Camera className="h-3 w-3" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{roleDisplayLabel(state.role)}</p>
              </div>
            </div>

            {/* Compact drop zone */}
            <div
              role="button"
              tabIndex={0}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
              className={`mt-3.5 flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed px-3 py-3 text-center transition-colors ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/60"
              }`}
            >
              <Upload className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-foreground">Drop photo or click to upload</p>
              <p className="text-[11px] text-muted-foreground">
                JPEG, PNG, WebP, GIF · max {MAX_FILE_SIZE_MB} MB
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Upload profile photo"
          />

          {preview && (
            <div className="mt-3 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-xs text-destructive hover:text-destructive"
                onClick={handleRemove}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove photo
              </Button>
            </div>
          )}
        </Card>

        {/* ── Info & Account Bento tiles ── */}
        <div className="space-y-3.5">
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Personal Information</h2>
            <form className="flex flex-col gap-2.5 sm:flex-row sm:items-end" onSubmit={handleSaveProfile}>
              <div className="flex-1 space-y-1">
                <Label htmlFor="profile-name" className="flex items-center gap-1.5 text-xs">
                  <User className="h-3.5 w-3.5 text-muted-foreground" /> Full name
                </Label>
                <Input
                  id="profile-name"
                  className="h-8 text-xs sm:text-sm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <Button type="submit" size="sm" className="h-8 shrink-0 px-3.5 text-xs">
                Save changes
              </Button>
            </form>
          </Card>

          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="mb-3 text-sm font-semibold text-foreground">Account Details</h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
                <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Shield className="h-3 w-3" /> Role
                </dt>
                <dd className="mt-1 truncate text-xs font-semibold text-foreground">{roleDisplayLabel(state.role)}</dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
                <dt className="text-[11px] text-muted-foreground">Username</dt>
                <dd className="mt-1 truncate font-mono text-xs font-medium text-foreground">
                  {user.username ?? user.email.split("@")[0]}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
                <dt className="text-[11px] text-muted-foreground">Account ID</dt>
                <dd className="mt-1 truncate font-mono text-xs text-muted-foreground">{user.id}</dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
                <dt className="text-[11px] text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
                    user.active
                      ? "bg-status-resolved text-status-resolved-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {user.active ? "Active" : "Inactive"}
                  </span>
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </FacilityShell>
  );
}
