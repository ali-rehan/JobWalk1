import { loadPerson, savePerson } from "@/lib/offlineDb";

export async function resolveSignedInPerson() {
  try {
    const response = await fetch("/api/auth/session");
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.person) {
      await savePerson(data.person);
      return { person: data.person, offline: false };
    }
    if (response.ok) return { person: null, offline: false };
  } catch {
    /* no signal, or the response never arrived */
  }

  try {
    const person = await loadPerson();
    return { person, offline: true };
  } catch {
    return { person: null, offline: true };
  }
}
