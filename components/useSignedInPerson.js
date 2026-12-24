"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { setPerson, clearCheckinState } from "@/store/checkinSlice";
import { store } from "@/store";
import { clearSignedInAccount } from "@/lib/offlineDb";
import { clearRememberLoginClient } from "@/lib/rememberLogin";
import { resolveSignedInPerson } from "@/lib/offlineSession";

export function useSignedInPerson() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [person, setPersonLocal] = useState(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await resolveSignedInPerson();
      if (!result.person) {
        router.replace("/");
        return;
      }
      if (cancelled) return;
      setPersonLocal(result.person);
      setOffline(result.offline);
      dispatch(setPerson(result.person));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [router, dispatch]);

  return { person, ready, offline };
}

export async function signOutAndLeave(router) {
  try {
    await fetch("/api/auth/session", { method: "DELETE" });
  } catch {
    /* still drop the saved person if the network is down */
  }
  await clearSignedInAccount();
  clearRememberLoginClient();
  store.dispatch(clearCheckinState());
  router.replace("/");
}
