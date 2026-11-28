import { useRef, useState } from "react";
import { Camera, Mail, Shield, Trash2, Upload, User } from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { PageHeader } from "@/components/facility-ui";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, initials } from "@/lib/facilitycare";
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
  const [email, setEmail] = useState(user.email);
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
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    saveUser({ ...user, name: name.trim(), email: email.trim() });
  };

  return (
    <FacilityShell>
      <PageHeader
        eyebrow="Account settings"
        title="My Profile"
        description="Update your profile photo, display name, and contact information."
      />

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        {/* ── Avatar card ── */}
        <Card className="rounded-lg border-border p-6 shadow-none">
          <h2 className="mb-4 text-sm font-semibold text-foreground">Profile Photo</h2>

          {/* Avatar preview */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Avatar className="h-28 w-28 ring-4 ring-border">
                {preview && <AvatarImage src={preview} alt={user.name} className="object-cover" />}
                <AvatarFallback className="bg-primary text-3xl font-bold text-primary-foreground">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              {/* Camera badge */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md transition-transform hover:scale-110"
                aria-label="Change profile photo"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <p className="text-center text-sm font-semibold text-foreground">{user.name}</p>
            <p className="text-center text-xs text-muted-foreground">{roleDisplayLabel(state.role)}</p>
          </div>

          {/* Drop zone */}
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
            className={`mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/60"
            }`}
          >
            <Upload className="h-6 w-6 text-muted-foreground" />
            <p className="text-xs font-medium text-foreground">
              Drag & drop or click to upload
            </p>
            <p className="text-[11px] text-muted-foreground">
              JPEG, PNG, WebP, GIF · max {MAX_FILE_SIZE_MB} MB
            </p>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Upload profile photo"
          />

          {/* Action buttons */}
          <div className="mt-4 flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Upload New Photo
            </Button>
            {preview && (
              <Button
                type="button"
                variant="ghost"
                className="w-full gap-2 text-destructive hover:text-destructive"
                onClick={handleRemove}
              >
                <Trash2 className="h-4 w-4" />
                Remove Photo
              </Button>
            )}
          </div>
        </Card>

        {/* ── Info card ── */}
        <div className="space-y-5">
          <Card className="rounded-lg border-border p-6 shadow-none">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Personal Information</h2>
            <form className="space-y-4" onSubmit={handleSaveProfile}>
              <div className="space-y-1.5">
                <Label htmlFor="profile-name" className="flex items-center gap-1.5 text-xs">
                  <User className="h-3.5 w-3.5 text-muted-foreground" /> Full name
                </Label>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-email" className="flex items-center gap-1.5 text-xs">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Email address
                </Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.edu"
                />
              </div>
              <Button type="submit" className="gap-2">
                Save changes
              </Button>
            </form>
          </Card>

          <Card className="rounded-lg border-border p-6 shadow-none">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Account Details</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Shield className="h-3.5 w-3.5" /> Role
                </dt>
                <dd className="ml-auto font-medium text-foreground">{roleDisplayLabel(state.role)}</dd>
              </div>
              <div className="flex items-center gap-3">
                <dt className="text-muted-foreground">Username</dt>
                <dd className="ml-auto font-mono text-xs text-foreground">
                  {user.username ?? user.email.split("@")[0]}
                </dd>
              </div>
              <div className="flex items-center gap-3">
                <dt className="text-muted-foreground">Account ID</dt>
                <dd className="ml-auto font-mono text-xs text-muted-foreground">{user.id}</dd>
              </div>
              <div className="flex items-center gap-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="ml-auto">
                  <span className={`rounded-sm px-2 py-0.5 text-xs font-medium ${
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
