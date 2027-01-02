"use client";

import { ConsentDraftProvider, useConsentDraft } from "c15t/next";
import { useHeadlessConsentUI } from "c15t/next/headless";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CONSENT_LABELS } from "@/constants/consent";

const CookiePreferences = () => {
  const draft = useConsentDraft();
  const { closeUI, performAction } = useHeadlessConsentUI();

  const savePreferences = async () => {
    const result = await performAction("save");
    if (result?.ok) closeUI();
    else if (draft.isStale) draft.reset();
  };

  return (
    <>
      <div className="grid gap-5">
        {draft.displayedCategories.map((category) => (
          <div key={category} className="flex items-center justify-between gap-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor={category}>{CONSENT_LABELS[category]?.title ?? category}</Label>
              <span className="text-sm text-muted-foreground">{CONSENT_LABELS[category]?.description}</span>
            </div>
            <Switch
              id={category}
              checked={draft.values[category]}
              disabled={category === "necessary"}
              onCheckedChange={(checked) => draft.set(category, checked)}
            />
          </div>
        ))}
      </div>
      <DialogFooter>
        <Button variant="outline" className="order-last sm:order-first" onClick={() => draft.reset()}>
          Reset
        </Button>
        <Button className="order-first sm:order-last" onClick={savePreferences}>
          Save Preferences
        </Button>
      </DialogFooter>
    </>
  );
};

export const CookieDialog = () => {
  const { closeUI, dialog } = useHeadlessConsentUI();

  return (
    <Dialog open={dialog.isVisible} onOpenChange={(open) => !open && closeUI()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cookie Preferences</DialogTitle>
          <DialogDescription>
            Customize your cookie preferences here. You can enable or disable different categories of cookies.
          </DialogDescription>
        </DialogHeader>
        <ConsentDraftProvider>
          <CookiePreferences />
        </ConsentDraftProvider>
      </DialogContent>
    </Dialog>
  );
};
