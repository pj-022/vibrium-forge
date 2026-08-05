import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function randomLatency(min = 80, max = 280) {
  return min + Math.random() * (max - min);
}

export async function withLatency<T>(fn: () => T, min = 80, max = 280): Promise<T> {
  await sleep(randomLatency(min, max));
  return fn();
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function streamText(
  text: string,
  onChunk: (chunk: string) => void,
  msPerWord = 18,
): Promise<void> {
  return new Promise((resolve) => {
    const words = text.split(/(\s+)/);
    let i = 0;
    const tick = () => {
      if (i >= words.length) {
        resolve();
        return;
      }
      onChunk(words[i]);
      i += 1;
      setTimeout(tick, msPerWord);
    };
    tick();
  });
}
