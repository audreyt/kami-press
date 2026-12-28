// not Bend: TypeScript declaration of the JSON transport.
import type { Action, Hold, Journal, Next, Ship, Step } from "./kernel.generated.mjs";
export function readEdition(request:string, edition:string, measurement:string): Hold | Ship;
export function readReserve(journal:string, verdict:string, budget:string): Step;
export function reserveEdition(journal:string, budget:string, request:string, edition:string, measurement:string): Step;
export function readRecord(journal:string, receiptPage:string): Journal;
export function readWithdraw(journal:string): Journal;
export function readCorrect(journal:string, original:string, verdict:string): Action;
export function readRework(profile:string, used:string, repeat:string): Next;
