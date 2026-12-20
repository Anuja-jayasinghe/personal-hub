import { allows, sharedVisible, type Access } from "@/features/people/access";

/**
 * What the vehicle page's one Add button offers (V.1a, C147; the owner-approved design). Each choice shows only
 * when the signed-in person may do it, with the same levels the actions check, so the menu never offers
 * something the server would then refuse. Pure: the page works the flags out on the server with this and
 * passes plain booleans down, so nothing about a person's access is decided in the browser.
 */

export type AddChoices = {
  /**
   * A paper (the one flow for papers, V.1b): Edit in Vehicle documents (the file) or Edit in Vehicles (the record);
   * what it saves depends on which of the two, and the sheet only offers what the person may do (`paper-flow.ts`).
   */
  paper: boolean;
  /** A service: needs Edit in Vehicles. */
  service: boolean;
  /** An odometer reading: needs Edit in Vehicles. */
  reading: boolean;
  /** A note: Edit in Tasks & notes plus Read-only-or-better access to the vehicle it is attached to. */
  note: boolean;
};

export function addChoices(access: Access): AddChoices {
  return {
    paper: allows(access, "vehicle_documents", "edit") || allows(access, "vehicles", "edit"),
    service: allows(access, "vehicles", "edit"),
    reading: allows(access, "vehicles", "edit"),
    note: sharedVisible(access, "vehicle", "edit"),
  };
}

/** True when there is nothing to add, so the page shows no Add button at all. */
export function hasAddChoice(choices: AddChoices): boolean {
  return choices.paper || choices.service || choices.reading || choices.note;
}
