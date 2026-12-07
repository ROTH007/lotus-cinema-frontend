// Branches for the public pages (Locations page, homepage section).
// Loaded from GET /api/branches, which returns only the branches the manager
// has switched on, in sort order.
import { useEffect, useState } from "react";
import { BranchesAPI } from "../../api/client";

// The branch's own map link, or a Google Maps search from its name and address.
export const mapsUrl = (b) =>
  b.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name}, ${b.address}`)}`;

// branches: null while loading, otherwise an array ([] when none or the request failed)
export function useBranches() {
  const [branches, setBranches] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    BranchesAPI.list()
      .then((r) => alive && setBranches(r.branches || []))
      .catch(() => {
        if (!alive) return;
        setFailed(true);
        setBranches([]);
      });
    return () => {
      alive = false;
    };
  }, []);
  return { branches, failed };
}
