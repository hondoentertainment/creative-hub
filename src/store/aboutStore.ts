import { readAbout } from "../utils/portfolio";
import { readJson, writeJson } from "./storage";

export interface AboutData {
  name?: string;
  bio?: string;
  photoUrl?: string;
  email?: string;
  links?: { label: string; url: string }[];
}

const STORAGE_KEY = "creative-hub-about";

export function getAbout(): AboutData {
  return readAbout(readJson(STORAGE_KEY));
}

export function saveAbout(data: AboutData): void {
  writeJson(STORAGE_KEY, data);
}
