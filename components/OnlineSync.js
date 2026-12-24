"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { flushNameplateQueue } from "@/lib/nameplateQueue";
import { flushSurveyPhotoQueue } from "@/lib/surveyPhotoQueue";
import {
  flushCustomerQueue,
  flushJobWalkProjectQueue,
  flushJobWalkQueue,
  savePerson,
} from "@/lib/offlineDb";
import {
  fetchProjectFromApi,
  setOnline,
  setPerson,
} from "@/store/checkinSlice";

export default function OnlineSync() {
  const dispatch = useDispatch();
  const { pk, sk, person, isOnline } = useSelector((state) => state.checkin);

  useEffect(() => {
    function syncOnlineStatus() {
      dispatch(setOnline(typeof navigator !== "undefined" ? navigator.onLine : true));
    }

    syncOnlineStatus();
    window.addEventListener("online", syncOnlineStatus);
    window.addEventListener("offline", syncOnlineStatus);
    return () => {
      window.removeEventListener("online", syncOnlineStatus);
      window.removeEventListener("offline", syncOnlineStatus);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!isOnline || !pk || !sk) return;
    dispatch(fetchProjectFromApi({ pk, sk }));
  }, [dispatch, isOnline, pk, sk]);

  useEffect(() => {
    if (!isOnline) return;
    flushNameplateQueue();
    flushSurveyPhotoQueue();
  }, [isOnline]);

  useEffect(() => {
    if (!isOnline) return;

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/auth/session");
        const data = await response.json();
        if (cancelled || !response.ok || !data.person) return;
        await savePerson(data.person);
        dispatch(setPerson(data.person));
        await flushCustomerQueue(data.person);
        await flushJobWalkProjectQueue(data.person);
        await flushJobWalkQueue(data.person);
        await flushSurveyPhotoQueue();
      } catch {
        /* keep persisted person when offline */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dispatch, isOnline]);

  return null;
}
