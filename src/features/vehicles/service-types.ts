import { appConfig } from "@/config/app.config";

/** Types are compared ignoring case and extra spaces. */
const plainKey = (type: string) => type.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * The name a service type has today (C448). A type that was renamed is still saved under its old name in older
 * records and in a saved oil-change rule; it is read as the new one, so nothing saved has to change.
 */
export function serviceTypeName(type: string): string {
  return appConfig.vehicles.renamedServiceTypes[plainKey(type)] ?? type;
}

/** What two types are compared by: "Oil  change" and "engine oil change" are one cycle. */
export const typeKey = (type: string) => plainKey(serviceTypeName(type));

/** A service record with today's name for its type: every query that reads services goes through this. */
export const withTypeName = <T extends { serviceType: string }>(service: T): T => ({ ...service, serviceType: serviceTypeName(service.serviceType) });
