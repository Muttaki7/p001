import { finance } from "./finance";
import { hr, leave } from "./hr";
import { inventory } from "./inventory";
import { purchasing } from "./purchasing";
import { sales } from "./sales";
import type { Resource } from "./types";

export const RESOURCES: Resource[] = [finance, sales, purchasing, inventory, hr, leave];
export const resourceFor = (key: string) => RESOURCES.find((r) => r.key === key);
