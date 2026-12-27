"use client";

import { useSyncExternalStore } from "react";
import { hand } from "@/lib/hand/engine";

export const useHand = () => useSyncExternalStore(hand.subscribe, hand.getSnapshot, hand.getSnapshot);
