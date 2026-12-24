"use client";

import { useDispatch, useSelector } from "react-redux";

//import { useCheckinState } from "@/store/hooks";
//const { person, project, dir, isOnline } = useCheckinState();

/** Shared check-in state (person, project, dir, keys, online). Persisted in localStorage. */
export function useCheckinState() {
  return useSelector((state) => state.checkin);
}

export function useCheckinDispatch() {
  return useDispatch();
}
