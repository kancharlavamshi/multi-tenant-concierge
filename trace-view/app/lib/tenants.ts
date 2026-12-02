// Display data for the two fictional hotels. Facts mirror seed_data/*.yaml so
// what the landing page and chat sidebar promise matches what the agent knows.

export type TenantId = "birchwood_harbor" | "juniper_ridge";
export type TenantCls = "birchwood" | "juniper";

export type Tenant = {
  id: TenantId;
  cls: TenantCls;
  label: string;
  short: string;
  initial: string;
  tagline: string;
  location: string;
  facts: { icon: string; label: string; value: string }[];
  rooms: { name: string; rate: number }[];
  suggestions: string[];
};

export const TENANTS: Tenant[] = [
  {
    id: "birchwood_harbor",
    cls: "birchwood",
    label: "Birchwood Harbor Inn",
    short: "Birchwood Harbor",
    initial: "B",
    tagline: "A pet-friendly harbor-side inn with a rooftop pool and sunset views over the water.",
    location: "Harbor-side · Coastal",
    facts: [
      { icon: "clock", label: "Check-in", value: "3:00 PM" },
      { icon: "paw", label: "Pets", value: "Welcome · $35" },
      { icon: "car", label: "Parking", value: "Free + EV" },
      { icon: "wave", label: "Pool", value: "Rooftop" },
    ],
    rooms: [
      { name: "Standard Double", rate: 149 },
      { name: "Harbor View Queen", rate: 189 },
      { name: "Lighthouse Suite", rate: 329 },
    ],
    suggestions: [
      "What time is check-in?",
      "Can I bring my dog?",
      "Is parking free?",
      "Book a Harbor View Queen next weekend",
    ],
  },
  {
    id: "juniper_ridge",
    cls: "juniper",
    label: "Juniper Ridge Lodge",
    short: "Juniper Ridge",
    initial: "J",
    tagline: "A slopeside mountain lodge with a heated pool, full spa, and ski storage at every space.",
    location: "Slopeside · Alpine",
    facts: [
      { icon: "clock", label: "Check-in", value: "4:00 PM" },
      { icon: "spa", label: "Spa", value: "Full service" },
      { icon: "car", label: "Parking", value: "Heated garage" },
      { icon: "snow", label: "Season", value: "Dec – Mar peak" },
    ],
    rooms: [
      { name: "Standard Twin", rate: 199 },
      { name: "Slopeside King", rate: 259 },
      { name: "Family Suite", rate: 389 },
    ],
    suggestions: [
      "What time can I check in?",
      "Is there a spa?",
      "Do you have ski storage?",
      "Book a Slopeside King for Jan 15–18",
    ],
  },
];

export const TENANT_LABELS: Record<string, string> = Object.fromEntries(
  TENANTS.map((t) => [t.id, t.label]),
);

export function tenantClass(id: string): TenantCls | "other" {
  if (id.startsWith("birchwood")) return "birchwood";
  if (id.startsWith("juniper")) return "juniper";
  return "other";
}

export function getTenant(id: string | null | undefined): Tenant | undefined {
  return TENANTS.find((t) => t.id === id);
}

export const ROUTE_META: Record<string, { label: string; icon: string }> = {
  retrieval: { label: "Knowledge base", icon: "book" },
  booking: { label: "Booking", icon: "calendar" },
  lead: { label: "Lead captured", icon: "user" },
  escalation: { label: "Team handoff", icon: "bell" },
  direct: { label: "Small talk", icon: "chat" },
  boundary: { label: "Tenant boundary", icon: "shield" },
};
